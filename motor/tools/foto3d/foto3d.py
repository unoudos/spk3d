#!/usr/bin/env python3
"""foto3d — de una foto a un recorte con transparencia (2D) y a un objeto 3D (.glb) para Spk3d.  By @uno_u_dos

  python foto3d.py foto.jpg                      → recorte PNG + objeto 3D (.glb)
  python foto3d.py foto.jpg --solo-recorte       → solo el recorte (no necesita PyTorch ni TripoSR)
  python foto3d.py a.jpg b.png --altura 1.8      → varias fotos; el objeto mide 1.8 unidades de alto
  python foto3d.py foto.jpg --resolucion 384     → más detalle en la malla (más memoria y más lento)

Salida (por defecto, ../../modelos/fotos/):  <nombre>_recorte.png  y  <nombre>.glb
El .glb sale con el color en los vértices, de pie sobre y=0 y centrado en x/z, listo para usar en el motor
("forma": "kit:..." o cargándolo como cualquier modelo de modelos/).

Necesita (para el 3D): PyTorch con CUDA 12.8+, rembg, trimesh y TripoSR (git clone https://github.com/VAST-AI-Research/TripoSR).
Dile dónde está TripoSR con --triposr RUTA, o con la variable TRIPOSR_DIR, o déjalo en una carpeta «TripoSR» junto a este script.
Ejecuta antes comprueba.py para ver qué falta.

Licencias: TripoSR es MIT. Anota en los créditos del juego que el modelo se generó con TripoSR (Stability AI / Tripo AI)
y que la foto de origen es tuya o libre de derechos.
"""
import argparse, os, sys, time

AQUI = os.path.dirname(os.path.abspath(__file__))


def busca_triposr(ruta):
    """Añade la carpeta de TripoSR al path de Python para poder hacer `import tsr`."""
    candidatos = [ruta, os.environ.get("TRIPOSR_DIR"), os.path.join(AQUI, "TripoSR"), os.path.join(AQUI, "..", "TripoSR")]
    for c in candidatos:
        if c and os.path.isdir(os.path.join(c, "tsr")):
            sys.path.insert(0, os.path.abspath(c))
            return os.path.abspath(c)
    return None


def normaliza(malla, altura):
    """Orienta (eje Y arriba), apoya sobre y=0, centra en x/z y escala a `altura` de alto."""
    import numpy as np
    b = malla.bounds
    centro_xz = (b[0] + b[1]) / 2
    malla.apply_translation([-centro_xz[0], -b[0][1], -centro_xz[2]])
    alto = malla.bounds[1][1]
    if alto > 0 and altura:
        malla.apply_scale(altura / alto)
    return malla


def orienta(malla):
    """TripoSR devuelve la malla tumbada; esta rotación es la misma que usa su demo de Gradio."""
    import numpy as np, trimesh
    malla.apply_transform(trimesh.transformations.rotation_matrix(-np.pi / 2, [1, 0, 0]))
    malla.apply_transform(trimesh.transformations.rotation_matrix(np.pi / 2, [0, 1, 0]))
    return malla


def main():
    ap = argparse.ArgumentParser(description="Foto → recorte 2D y objeto 3D (.glb)")
    ap.add_argument("fotos", nargs="+", help="una o varias imágenes (jpg, png…)")
    ap.add_argument("--salida", default=os.path.join(AQUI, "..", "..", "modelos", "fotos"), help="carpeta de salida")
    ap.add_argument("--nombre", help="nombre de salida (solo si das una foto; por defecto el de la foto)")
    ap.add_argument("--solo-recorte", action="store_true", help="solo quitar el fondo (sin 3D)")
    ap.add_argument("--altura", type=float, default=1.0, help="alto del objeto 3D en unidades del motor (0 = no escalar)")
    ap.add_argument("--resolucion", type=int, default=256, help="resolución de la malla (256 normal, 384/512 más detalle)")
    ap.add_argument("--proporcion", type=float, default=0.85, help="cuánto del cuadro ocupa el objeto al generar el 3D")
    ap.add_argument("--sin-girar", action="store_true", help="no aplicar la rotación de orientación (si sale mal puesto, prueba con/sin esto)")
    ap.add_argument("--triposr", help="carpeta donde está TripoSR (clonada de GitHub)")
    ap.add_argument("--dispositivo", default="cuda:0")
    a = ap.parse_args()

    if a.nombre and len(a.fotos) > 1:
        ap.error("--nombre solo se puede usar con una foto")
    os.makedirs(a.salida, exist_ok=True)

    try:
        import rembg
        from PIL import Image
    except ImportError as e:
        sys.exit(f"Falta un paquete ({e.name}). Prueba:  pip install rembg[gpu] pillow   (o rembg si no usas GPU para esto)")

    sesion = rembg.new_session()           # descarga el modelo U2Net la primera vez (~170 MB)

    modelo = None
    if not a.solo_recorte:
        try:
            import torch, trimesh
        except ImportError as e:
            sys.exit(f"Falta {e.name}. Ejecuta comprueba.py para ver qué instalar (o usa --solo-recorte).")
        if not busca_triposr(a.triposr):
            sys.exit("No encuentro TripoSR. Clónalo con:  git clone https://github.com/VAST-AI-Research/TripoSR\n"
                     "y pásame la carpeta con --triposr RUTA (o la variable TRIPOSR_DIR).")
        try:
            from tsr.system import TSR
            from tsr.utils import resize_foreground
        except Exception as e:
            sys.exit(f"TripoSR no se pudo importar: {e}\nSi dice torchmcubes: hace falta compilarlo (Build Tools de Visual Studio + CUDA Toolkit).")
        dispositivo = a.dispositivo if torch.cuda.is_available() else "cpu"
        if dispositivo == "cpu":
            print("AVISO: PyTorch no ve la GPU; irá por CPU (muy lento). Ejecuta comprueba.py.")
        t0 = time.time()
        print("Cargando TripoSR (la primera vez descarga el modelo, ~1.7 GB)…")
        modelo = TSR.from_pretrained("stabilityai/TripoSR", config_name="config.yaml", weight_name="model.ckpt")
        modelo.renderer.set_chunk_size(8192)
        modelo.to(dispositivo)
        print(f"  modelo listo en {time.time() - t0:.1f} s")

    for ruta in a.fotos:
        nombre = a.nombre or os.path.splitext(os.path.basename(ruta))[0]
        print(f"\n== {ruta} → {nombre}")
        t0 = time.time()
        img = Image.open(ruta).convert("RGB")
        recorte = rembg.remove(img, session=sesion)                     # RGBA, fondo transparente
        bbox = recorte.getbbox()
        if bbox:
            recorte = recorte.crop(bbox)                                # ajustado al objeto
        r_png = os.path.join(a.salida, nombre + "_recorte.png")
        recorte.save(r_png)
        print(f"  recorte: {r_png}  ({time.time() - t0:.1f} s)")
        if a.solo_recorte:
            continue

        import numpy as np
        t1 = time.time()
        cuadro = resize_foreground(recorte, a.proporcion)               # objeto centrado y con margen
        arr = np.array(cuadro).astype(np.float32) / 255.0
        arr = arr[:, :, :3] * arr[:, :, 3:4] + (1 - arr[:, :, 3:4]) * 0.5   # fondo gris medio, como espera el modelo
        entrada = Image.fromarray((arr * 255.0).astype(np.uint8))
        with torch.no_grad():
            codigos = modelo([entrada], device=dispositivo)
        mallas = modelo.extract_mesh(codigos, True, resolution=a.resolucion)   # True = color en los vértices
        malla = mallas[0]
        if not a.sin_girar:
            malla = orienta(malla)
        malla = normaliza(malla, a.altura)
        g_glb = os.path.join(a.salida, nombre + ".glb")
        malla.export(g_glb)
        print(f"  objeto 3D: {g_glb}  ({len(malla.vertices)} vértices, {time.time() - t1:.1f} s)")
        if dispositivo != "cpu":
            torch.cuda.empty_cache()

    print("\nListo.")


if __name__ == "__main__":
    main()
