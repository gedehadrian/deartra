"""[BARU-UAS] Evaluasi detektor: baseline vs OffPlatformGuard (presisi, recall, F1, salah tangkap)."""

from __future__ import annotations

from dataclasses import asdict, dataclass


@dataclass
class DetectorMetrics:
    name: str
    n: int
    tp: int
    fp: int
    tn: int
    fn: int
    precision: float
    recall: float
    f1: float
    false_positive_rate: float

    def to_dict(self) -> dict:
        return asdict(self)


def evaluate(detector, rows: list[tuple[str, int]]) -> DetectorMetrics:
    tp = fp = tn = fn = 0
    for text, label in rows:
        pred = detector.is_flagged(text)
        if pred and label:
            tp += 1
        elif pred and not label:
            fp += 1
        elif not pred and label:
            fn += 1
        else:
            tn += 1
    precision = tp / (tp + fp) if tp + fp else 0.0
    recall = tp / (tp + fn) if tp + fn else 0.0
    f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
    fpr = fp / (fp + tn) if fp + tn else 0.0
    return DetectorMetrics(
        name=detector.name, n=len(rows), tp=tp, fp=fp, tn=tn, fn=fn,
        precision=round(precision, 4), recall=round(recall, 4), f1=round(f1, 4),
        false_positive_rate=round(fpr, 4),
    )


def errors(detector, rows: list[tuple[str, int]], limit: int = 5) -> dict[str, list[str]]:
    fps, fns = [], []
    for text, label in rows:
        pred = detector.is_flagged(text)
        if pred and not label and len(fps) < limit:
            fps.append(text)
        if not pred and label and len(fns) < limit:
            fns.append(text)
    return {"salah_tangkap": fps, "terlewat": fns}
