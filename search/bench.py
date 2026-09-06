from pathlib import Path

from sentence_transformers import CrossEncoder

model = CrossEncoder("cross-encoder/ms-marco-MiniLM-L-6-v2")

query = "best VPN service"

input_dir = Path("../input-variants")
files = sorted(input_dir.glob("*.txt"), key=lambda p: p.name)

document_ids = [f.name[0:-4] for f in files]

documents = [f.read_text(encoding="utf-8").strip() for f in files]

pairs = [(query, doc) for doc in documents]
scores = model.predict(pairs)

for idx, score in enumerate(scores):
    print(f"{document_ids[idx]}\t{score:.4f}")
