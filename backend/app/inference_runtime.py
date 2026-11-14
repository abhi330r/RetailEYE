"""Share immutable ONNX weights, while each camera keeps its own YOLO tracker."""
import os
from functools import lru_cache


@lru_cache(maxsize=2)
def cpu_session(path):
    import onnxruntime as ort

    options = ort.SessionOptions()
    options.intra_op_num_threads = max(1, min(4, os.cpu_count() or 1))
    options.inter_op_num_threads = 1
    options.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
    # Three default ORT pools otherwise spin on idle cores between camera jobs.
    options.add_session_config_entry("session.intra_op.allow_spinning", "0")
    options.add_session_config_entry("session.inter_op.allow_spinning", "0")
    return ort.InferenceSession(path, sess_options=options, providers=["CPUExecutionProvider"])


def use_shared_cpu_session(predictor):
    """YOLO's start callback runs after backend setup, before warmup/inference."""
    model = predictor.model
    backend = getattr(model, "backend", model)  # Support both Ultralytics layouts.
    session = getattr(backend, "session", None)
    if session is None or session.get_providers() != ["CPUExecutionProvider"]:
        return
    # Repeated starts should not rebuild the default session or the shared one.
    path = str(predictor.args.model)
    backend.session = cpu_session(path)
