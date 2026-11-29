#!/usr/bin/env python3
"""Comprueba si este PC está listo para convertir fotos en objetos 3D (TripoSR y similares).
Uso:  python comprueba.py
No instala nada: solo mira y te dice qué falta y qué comando usar.  By @uno_u_dos"""
import importlib.util, platform, shutil, subprocess, sys

OK, MAL, AVISO = "[ OK ]", "[FALTA]", "[AVISO]"
faltan = []

def linea(estado, texto):
    print(f"{estado} {texto}")

def hay(modulo):
    return importlib.util.find_spec(modulo) is not None

print(f"Python {sys.version.split()[0]} · {platform.system()} {platform.release()} · {platform.machine()}\n")

# ── Python ──
v = sys.version_info
if (3, 9) <= (v.major, v.minor) <= (3, 12):
    linea(OK, "Versión de Python adecuada (3.9–3.12).")
else:
    linea(AVISO, "TripoSR y sus dependencias van mejor con Python 3.10–3.12. Con otra versión puede que algún paquete no instale.")

# ── PyTorch + GPU ──
torch = None
if hay("torch"):
    import torch  # noqa
    cu = torch.version.cuda
    linea(OK, f"PyTorch {torch.__version__} (compilado con CUDA {cu}).")
    if torch.cuda.is_available():
        n = torch.cuda.get_device_name(0)
        cap = torch.cuda.get_device_capability(0)
        gb = torch.cuda.get_device_properties(0).total_memory / 1024**3
        linea(OK, f"GPU: {n} · capacidad sm_{cap[0]}{cap[1]} · {gb:.1f} GB de memoria.")
        arch = torch.cuda.get_arch_list()
        sm = f"sm_{cap[0]}{cap[1]}"
        if sm not in arch and not any(a.startswith("compute_") and a[8:] == f"{cap[0]}{cap[1]}" for a in arch):
            linea(MAL, f"Este PyTorch NO incluye {sm} (trae: {', '.join(arch)}). Es el problema típico de la serie RTX 50.")
            faltan.append("torch")
        else:
            try:
                a = torch.randn(512, 512, device="cuda"); b = (a @ a).sum().item()
                linea(OK, "Prueba de cálculo en la GPU correcta.")
            except Exception as e:  # noqa
                linea(MAL, f"La GPU falla al calcular: {e}")
                faltan.append("torch")
    else:
        linea(MAL, "PyTorch no ve la GPU (es la versión solo-CPU, o el driver es antiguo).")
        faltan.append("torch")
else:
    linea(MAL, "PyTorch no está instalado.")
    faltan.append("torch")

# ── paquetes ──
for modulo, nombre in [("rembg", "rembg (quitar fondo)"), ("onnxruntime", "onnxruntime"), ("trimesh", "trimesh (exportar .glb)"),
                       ("PIL", "Pillow"), ("numpy", "numpy"), ("omegaconf", "omegaconf"), ("einops", "einops"),
                       ("transformers", "transformers"), ("huggingface_hub", "huggingface_hub")]:
    if hay(modulo):
        linea(OK, nombre)
    else:
        linea(MAL, nombre); faltan.append(modulo)

if hay("onnxruntime"):
    import onnxruntime as ort
    proveedores = ort.get_available_providers()
    linea(OK if "CUDAExecutionProvider" in proveedores else AVISO,
          "onnxruntime usa: " + ", ".join(proveedores) + ("" if "CUDAExecutionProvider" in proveedores else "  (quitar fondo irá por CPU: vale, solo más lento)"))

# ── TripoSR y compilador (torchmcubes se compila en Windows) ──
linea(OK if hay("tsr") else MAL, "TripoSR (paquete 'tsr')")
if not hay("tsr"): faltan.append("tsr")
linea(OK if hay("torchmcubes") else MAL, "torchmcubes (extrae la malla; en Windows hay que compilarlo)")
if not hay("torchmcubes"): faltan.append("torchmcubes")

def herramienta(cmd, nombre, necesaria=False):
    ruta = shutil.which(cmd)
    linea(OK if ruta else (MAL if necesaria else AVISO), f"{nombre}" + (f" ({ruta})" if ruta else ""))
    return ruta

print()
herramienta("git", "git", True)
nvcc = herramienta("nvcc", "CUDA Toolkit (nvcc) — hace falta para compilar torchmcubes con GPU")
cl = herramienta("cl", "Compilador de Visual Studio (cl.exe) — hace falta para compilar torchmcubes en Windows")
if nvcc:
    try:
        print("       " + subprocess.run(["nvcc", "--version"], capture_output=True, text=True).stdout.strip().splitlines()[-1])
    except Exception:
        pass

# ── veredicto ──
print("\n" + "=" * 70)
if not faltan:
    print("Todo listo: ya se puede instalar/usar TripoSR.")
else:
    print("Para dejarlo listo:")
    if "torch" in faltan:
        print("  1) PyTorch con CUDA 12.8 o superior (necesario para la serie RTX 50):")
        print("       pip install torch torchvision --index-url https://download.pytorch.org/whl/cu128")
    otros = [m for m in faltan if m not in ("torch", "tsr", "torchmcubes")]
    if otros:
        pip = {"PIL": "pillow", "omegaconf": "omegaconf==2.3.0", "rembg": "rembg[gpu]", "onnxruntime": "onnxruntime-gpu"}
        print("  2) Paquetes: pip install " + " ".join(pip.get(m, m) for m in otros))
    if "tsr" in faltan or "torchmcubes" in faltan:
        print("  3) TripoSR (git clone https://github.com/VAST-AI-Research/TripoSR) y torchmcubes.")
        if platform.system() == "Windows" and not cl:
            print("     En Windows torchmcubes se compila: hacen falta las «Build Tools de Visual Studio»")
            print("     (carga de trabajo «Desarrollo para el escritorio con C++») y, para usar la GPU, el CUDA Toolkit 12.8.")
    print("\nCuando lo tengas, vuelve a ejecutar este script y pásame lo que imprima.")
