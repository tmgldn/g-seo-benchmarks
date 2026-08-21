from pathlib import Path

from sentence_transformers import CrossEncoder

model = CrossEncoder("cross-encoder/ms-marco-MiniLM-L-6-v2")

query = "best vpn"

input_dir = Path("../input")
files = sorted(input_dir.glob("*.txt"), key=lambda p: int(p.stem))

# documents = [f.read_text(encoding="utf-8").strip() for f in files]


def remove_fourth_paragraph(text):
    paragraphs = text.split("\n\n")
    del paragraphs[3]
    return "\n\n".join(paragraphs)


documents = [
    remove_fourth_paragraph(f.read_text(encoding="utf-8").strip()) for f in files
]

pairs = [(query, doc) for doc in documents]
scores = model.predict(pairs)

# rank by score, highest first
ranked = sorted(enumerate(scores), key=lambda x: x[1], reverse=True)

print(f"Query: {query!r}\n")
for rank, (idx, score) in enumerate(ranked, start=1):
    print(f"{idx},{score:.4f}")
