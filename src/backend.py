# src/backend.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import serial  # pip install pyserial
import json
import threading
import time
import csv
import os
import math
from datetime import datetime, timedelta

app = FastAPI(title="NGSC V3.0 Ground Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- UMBILICAL CORD (SERIAL) CONFIGURATION ---
SIMULATION_MODE = os.getenv("RENDER") is not None or os.getenv("SIMULATION_MODE") == "True"
COM_PORT = os.environ.get("ARDUINO_COM_PORT", "COM7")
BAUD_RATE = 115200

# --- RECONNECTION POLICY ---
RECONNECT_MIN_DELAY_S = 1.0
RECONNECT_MAX_DELAY_S = 30.0

# --- SYSTEM CONFIGURATION ---
state_lock = threading.Lock()
serial_io_lock = threading.Lock()
serial_port = None
_shutdown_event = threading.Event()

# --- LOGGING SETUP ---
LOG_DIR = os.path.abspath("data/telemetry/hil_side")
os.makedirs(LOG_DIR, exist_ok=True)
timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
current_log_file = os.path.join(LOG_DIR, f"hil_session_{timestamp}.csv")

_log_file = None
_log_writer = None

try:
    _log_file = open(current_log_file, "w", newline="")
    _log_writer = csv.writer(_log_file)
    _log_writer.writerow(
        ["timestamp", "pitch", "roll", "yaw", "light", "led_status", "solar_status", "mode"]
    )
    _log_file.flush()
except Exception as e:
    print(f"[RECORDER] Error: {e}")

# --- STATE STORE ---
ground_state = {
    "connected": False,
    "last_packet_time": 0,
    "telemetry": {
        "pitch": 0.0,
        "roll": 0.0,
        "accel_z": 9.8,
        "light": 0,
        "status": {"led": "OFF", "solar": "RETRACTED", "mode": "MANUAL"},
    },
}


def _set_link_disconnected():
    with state_lock:
        ground_state["connected"] = False


def _apply_telemetry_packet(packet: dict):
    with state_lock:
        ground_state["last_packet_time"] = time.time()
        ground_state["connected"] = True
        ground_state["telemetry"]["pitch"] = packet.get("pitch", 0.0)
        ground_state["telemetry"]["roll"] = packet.get("roll", 0.0)
        ground_state["telemetry"]["light"] = packet.get("light", 0)
        if "status" in packet:
            ground_state["telemetry"]["status"] = packet["status"]


def _log_telemetry_packet(packet: dict):
    if not _log_writer:
        return
    s = packet.get("status", {})
    try:
        _log_writer.writerow(
            [
                datetime.now().strftime("%H:%M:%S"),
                packet.get("pitch", 0),
                packet.get("roll", 0),
                packet.get("yaw", 0),
                packet.get("light", 0),
                s.get("led"),
                s.get("solar"),
                s.get("mode"),
            ]
        )
        _log_file.flush()
    except Exception as e:
        print(f"[ERROR] CSV write failed: {e}")


def _close_serial_port():
    """Close the serial handle and clear the global reference."""
    global serial_port
    with serial_io_lock:
        port = serial_port
        serial_port = None
        if port is None:
            return
        try:
            if port.is_open:
                port.close()
        except serial.SerialException as e:
            print(f"[WARN] Error while closing serial port: {e}")


def _open_serial_port() -> bool:
    """Attempt to open the configured COM port. Returns True on success."""
    global serial_port
    with serial_io_lock:
        if serial_port is not None and serial_port.is_open:
            return True
        try:
            serial_port = serial.Serial(COM_PORT, BAUD_RATE, timeout=1)
            print(f"[BACKEND] Hardline Umbilical Connected on {COM_PORT} at {BAUD_RATE} baud.")
            return True
        except (serial.SerialException, OSError) as e:
            serial_port = None
            print(f"[WARN] Could not open {COM_PORT}: {e}")
            print("Is the Arduino IDE Serial Monitor open? IT MUST BE CLOSED!")
            return False


def _wait_for_reconnect(delay_s: float) -> float:
    """Interruptible backoff wait. Returns the next delay (exponential)."""
    if _shutdown_event.wait(delay_s):
        return delay_s
    return min(delay_s * 2, RECONNECT_MAX_DELAY_S)


def _read_serial_line() -> str | None:
    """
    Read one line from the umbilical if data is waiting.
    Must be called with serial_io_lock held by the caller.
    """
    if serial_port is None or not serial_port.is_open:
        return None
    if serial_port.in_waiting <= 0:
        return None
    return serial_port.readline().decode("utf-8").strip()


def _handle_telemetry_line(line: str):
    if not line.startswith("TELEM:"):
        return
    json_str = line.replace("TELEM:", "", 1)
    try:
        packet = json.loads(json_str)
    except json.JSONDecodeError as e:
        print(f"[WARN] Malformed JSON packet: {e}")
        return
    _apply_telemetry_packet(packet)
    _log_telemetry_packet(packet)


def _serial_read_loop():
    """Inner loop: ingest telemetry while the port remains healthy."""
    while not _shutdown_event.is_set():
        try:
            with serial_io_lock:
                line = _read_serial_line()
        except UnicodeDecodeError as e:
            print(f"[WARN] Invalid bytes in serial buffer: {e}")
            continue
        except serial.SerialException as e:
            print(f"[ERROR] Serial connection lost: {e}")
            _set_link_disconnected()
            _close_serial_port()
            return

        if line is None:
            time.sleep(0.01)
            continue

        try:
            _handle_telemetry_line(line)
        except Exception as e:
            print(f"[ERROR] Telemetry processing failed: {e}")


def simulated_telemetry_loop():
    """Inner loop: generate synthetic telemetry for cloud/testing."""
    print("[INFO] Starting Simulated Telemetry Loop (10Hz).")
    while not _shutdown_event.is_set():
        t = time.time()
        pitch = math.sin(t * 0.5) * 45.0
        roll = math.cos(t * 0.3) * 45.0
        yaw = (t * 10) % 360.0
        light = int(abs(math.sin(t * 0.1)) * 1023)
        
        with state_lock:
            ground_state["last_packet_time"] = time.time()
            ground_state["connected"] = True
            ground_state["telemetry"]["pitch"] = pitch
            ground_state["telemetry"]["roll"] = roll
            ground_state["telemetry"]["yaw"] = yaw
            ground_state["telemetry"]["light"] = light
            status_snapshot = dict(ground_state["telemetry"]["status"])

        _log_telemetry_packet({
            "pitch": round(pitch, 2),
            "roll": round(roll, 2),
            "yaw": round(yaw, 2),
            "light": light,
            "status": status_snapshot,
        })
            
        time.sleep(0.1)


def serial_listener():
    """
    Supervised background worker: open the umbilical, ingest 10Hz telemetry,
    and automatically reconnect with exponential backoff after any fault.
    """
    if SIMULATION_MODE:
        simulated_telemetry_loop()
        return

    global _log_file, _log_writer
    reconnect_delay = RECONNECT_MIN_DELAY_S

    while not _shutdown_event.is_set():
        _set_link_disconnected()

        if not _open_serial_port():
            reconnect_delay = _wait_for_reconnect(reconnect_delay)
            continue

        reconnect_delay = RECONNECT_MIN_DELAY_S
        _serial_read_loop()

        if not _shutdown_event.is_set():
            print(f"[INFO] Reconnecting to {COM_PORT} in {reconnect_delay:.1f}s...")
            reconnect_delay = _wait_for_reconnect(reconnect_delay)

    if _log_file:
        _log_file.close()
        _log_file = None
        _log_writer = None
    print("Serial listener stopped.")


threading.Thread(target=serial_listener, daemon=True).start()


@app.get("/status")
def get_status():
    with state_lock:
        if time.time() - ground_state["last_packet_time"] > 2.0:
            ground_state["connected"] = False
        return ground_state


class ModeRequest(BaseModel):
    mode: str  # "SIM" or "HIL"


@app.post("/api/mode")
def set_data_source_mode(req: ModeRequest):
    global SIMULATION_MODE
    target = req.mode.upper().strip()
    if target == "SIM":
        SIMULATION_MODE = True
        _close_serial_port()
        return {"status": "success", "source_mode": "SIM"}
    elif target == "HIL":
        SIMULATION_MODE = False
        return {"status": "success", "source_mode": "HIL", "com_port": COM_PORT}
    return {"status": "error", "message": "Invalid mode. Use SIM or HIL."}


_orbit_engine = None
_orbit_lock = threading.Lock()


def _get_orbit_engine():
    global _orbit_engine
    with _orbit_lock:
        if _orbit_engine is None:
            from src.orbit_engine import OrbitEngine
            _orbit_engine = OrbitEngine()
        return _orbit_engine


@app.get("/api/orbit/live")
def get_live_orbit(satellite: str = "ISS (ZARYA)"):
    try:
        engine = _get_orbit_engine()
        sat = engine.get_satellite_by_name(satellite)
        if sat is not None:
            t_now = engine.ts.now()
            geocentric = sat.at(t_now)
            subpoint = geocentric.subpoint()
            vel = geocentric.velocity.km_per_s
            speed = math.sqrt(vel[0] ** 2 + vel[1] ** 2 + vel[2] ** 2)
            # Compute full ~96-minute orbital ground track
            track = []
            for m in range(-45, 51, 2):
                t_pt = engine.ts.utc(
                    t_now.utc_datetime() + timedelta(minutes=m)
                )
                sp = sat.at(t_pt).subpoint()
                track.append([round(sp.longitude.degrees, 3), round(sp.latitude.degrees, 3)])
            return {
                "satellite": satellite,
                "lat": round(subpoint.latitude.degrees, 4),
                "lon": round(subpoint.longitude.degrees, 4),
                "alt_km": round(subpoint.elevation.km, 2),
                "vel_kms": round(speed, 2),
                "track": track,
                "source": "SGP4",
            }
    except Exception as e:
        print(f"[ORBIT FALLBACK] {e}")

    # Graceful fallback if Skyfield/TLEs aren't available
    t = time.time()
    lat = round(51.6 * math.sin(t / 40.0), 4)
    lon = round(((t * 2.5) % 360.0) - 180.0, 4)
    return {
        "satellite": satellite,
        "lat": lat,
        "lon": lon,
        "alt_km": 418.4,
        "vel_kms": 7.66,
        "track": [[((lon + i * 6 + 180) % 360) - 180, 51.6 * math.sin((t + i * 24) / 40.0)] for i in range(-10, 15)],
        "source": "FALLBACK",
    }


@app.get("/keep-alive")
def keep_alive():
    return {"status": "alive"}


@app.get("/api/satellites")
def get_satellites():
    config_path = os.path.abspath("config/satellites.json")
    if os.path.exists(config_path):
        try:
            with open(config_path, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception as e:
            return {"satellites": [], "error": str(e)}
    return {
        "satellites": [
            {"name": "ISS (ZARYA)", "norad_id": 25544, "freq_mhz": 145.800},
            {"name": "GTUSAT-1", "norad_id": 99901, "freq_mhz": 437.500},
            {"name": "NOAA 19", "norad_id": 33591, "freq_mhz": 137.100},
        ]
    }


@app.get("/api/passes")
def get_passes(satellite: str = "ISS (ZARYA)"):
    now = datetime.utcnow()
    passes = []
    offsets = [4, 98, 194, 290, 385]
    max_els = [67.4, 24.1, 81.2, 15.8, 49.6]
    az_aos = [312, 185, 290, 45, 210]
    az_los = [138, 12, 114, 198, 35]
    durations = [9.2, 5.4, 10.1, 3.8, 7.6]
    for i, off in enumerate(offsets):
        aos = now + timedelta(minutes=off)
        los = aos + timedelta(minutes=durations[i])
        passes.append({
            "id": i + 1,
            "satellite": satellite,
            "aos_utc": aos.strftime("%H:%M:%S"),
            "los_utc": los.strftime("%H:%M:%S"),
            "duration_min": durations[i],
            "max_elevation_deg": max_els[i],
            "aos_azimuth_deg": az_aos[i],
            "los_azimuth_deg": az_los[i],
            "quality": "EXCELLENT" if max_els[i] > 50 else ("GOOD" if max_els[i] > 20 else "LOW"),
        })
    return {"station": "Ahmedabad, IN (23.0225°N, 72.5714°E)", "passes": passes}


@app.get("/api/vault/logs")
def get_vault_logs():
    project_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    base_dir = os.path.join(project_root, "data", "telemetry")
    logs = []
    for folder in ["hil_side", "mission_control"]:
        folder_path = os.path.join(base_dir, folder)
        if not os.path.exists(folder_path):
            continue
        for fname in sorted(os.listdir(folder_path), reverse=True):
            if fname.endswith(".csv"):
                fpath = os.path.join(folder_path, fname)
                stat = os.stat(fpath)
                logs.append({
                    "id": f"{folder}/{fname}",
                    "folder": folder,
                    "filename": fname,
                    "size_bytes": stat.st_size,
                    "modified": datetime.fromtimestamp(stat.st_mtime).strftime("%Y-%m-%d %H:%M:%S"),
                })
    return {"logs": logs}


@app.get("/api/vault/preview")
def preview_vault_log(id: str, limit: int = 50):
    project_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    base_dir = os.path.join(project_root, "data", "telemetry")
    safe_path = os.path.abspath(os.path.join(base_dir, id))
    if not safe_path.startswith(base_dir) or not os.path.exists(safe_path):
        return {"headers": [], "rows": [], "error": "Log file not found"}
    rows = []
    headers = []
    try:
        with open(safe_path, "r", encoding="utf-8") as f:
            reader = csv.reader(f)
            headers = next(reader, [])
            for idx, row in enumerate(reader):
                if idx >= limit:
                    break
                rows.append(row)
    except Exception as e:
        return {"headers": [], "rows": [], "error": str(e)}
    return {"headers": headers, "rows": rows}


class Command(BaseModel):
    action: str


@app.post("/command")
def send_command(cmd: Command):
    if SIMULATION_MODE:
        action = cmd.action.upper().strip()
        with state_lock:
            status = ground_state["telemetry"]["status"]
            if action == "LED_ON":
                status["led"] = "ON"
            elif action == "LED_OFF":
                status["led"] = "OFF"
            elif action == "SOLAR_DEPLOY":
                status["solar"] = "DEPLOYED"
            elif action == "SOLAR_RETRACT":
                status["solar"] = "RETRACTED"
            elif action == "MODE_AUTO":
                status["mode"] = "AUTO"
            elif action == "MODE_MANUAL":
                status["mode"] = "MANUAL"
        print(f"[SIM FIRED] {cmd.action}")
        return {"status": "success"}

    command_str = f"{cmd.action}\n"
    encoded = command_str.encode("utf-8")

    try:
        with serial_io_lock:
            if serial_port is None or not serial_port.is_open:
                return {"status": "error", "message": "Umbilical disconnected."}

            bytes_written = serial_port.write(encoded)
            serial_port.flush()

        if bytes_written != len(encoded):
            print(f"[WARN] Incomplete write: {bytes_written}/{len(encoded)} bytes")
            return {"status": "error", "message": "Incomplete write"}

        print(f"[HARDLINE FIRED] {cmd.action} over {COM_PORT}")
        return {"status": "success"}

    except serial.SerialException as e:
        print(f"[COMMAND ERROR] Serial exception: {e}")
        _set_link_disconnected()
        _close_serial_port()
        return {"status": "error", "message": f"Serial error: {str(e)}"}
    except Exception as e:
        print(f"[COMMAND ERROR] {e}")
        return {"status": "error", "message": str(e)}


@app.on_event("shutdown")
def shutdown_event():
    """Graceful shutdown handler."""
    print("[INFO] Shutting down...")
    _shutdown_event.set()
    _close_serial_port()

    if _log_file:
        _log_file.close()
        print("[INFO] Log file closed.")
