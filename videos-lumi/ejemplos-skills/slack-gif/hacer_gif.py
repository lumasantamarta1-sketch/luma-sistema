"""Ejemplo de slack-gif-creator: arma el GIF con GIFBuilder y lo valida para Slack.
Uso: python3 ejemplos-skills/slack-gif/hacer_gif.py <carpeta_de_cuadros> <salida.gif>"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / ".claude/skills/slack-gif-creator"))
from PIL import Image  # noqa: E402
from core.gif_builder import GIFBuilder  # noqa: E402
from core.validators import validate_gif  # noqa: E402

frames_dir, out = Path(sys.argv[1]), sys.argv[2]
b = GIFBuilder(width=480, height=480, fps=15)
for f in sorted(frames_dir.glob("*.png")):
    b.add_frame(Image.open(f).convert("RGB"))
b.save(out, num_colors=96, remove_duplicates=False)
print(validate_gif(out, is_emoji=False))
