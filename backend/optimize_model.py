"""Export the default 768px CPU model. Run once after installing requirements-optimize.txt."""
from pathlib import Path
import torch
from ultralytics import YOLO

if __name__ == "__main__":
    root = Path(__file__).resolve().parent.parent
    weights = root / "yolo11n.pt"
    if not weights.is_file():
        weights = root / "backend" / "yolo11n.pt"
    if not weights.is_file():
        raise SystemExit("Missing yolo11n.pt in project root or backend")
    torch.set_num_threads(4)
    exported = Path(YOLO(str(weights)).export(
        format="onnx", imgsz=(448, 768), dynamic=False,
        simplify=False, opset=17, device="cpu",
    ))
    target = weights.with_name("yolo11n_768.onnx")
    exported.replace(target)
    print(f"Optimized model ready: {target}. Restart the backend.")
