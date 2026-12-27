import bpy, sys, os, importlib, zipfile, glob
U = os.environ.get('OFFICINA', os.path.dirname(os.path.abspath(__file__))) # cartella con mpfb.zip, forma.json, atlante.json
def di(pkg, key):
    for a in list(sys.modules):
        if a.endswith(pkg): return getattr(importlib.import_module(a), key)
    raise ValueError(pkg)
def prepara():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    try: bpy.ops.preferences.addon_enable(module='bl_ext.user_default.mpfb')
    except Exception as e: print('enable', e)
    if not any(m.endswith('mpfb.services.humanservice') for m in sys.modules):
        print(bpy.ops.extensions.package_install_files(filepath=U + '/mpfb.zip', repo='user_default', enable_on_install=True))
