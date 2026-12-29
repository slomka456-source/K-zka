# Odtwarza gra/model.js: sh zrob.sh PYTHON_Z_BPY (uruchamiać z głównego katalogu; Blender: pip install bpy)
PY=${1:-python3}; NODE_PATH=${NODE_PATH:-node_modules} ${ESB:-node_modules/.bin/esbuild} narzedzia/model/ksztalt.js --bundle --platform=node --outfile=build/k.cjs --log-level=error || exit 1
for w in kid adult; do (node build/k.cjs build/$w.json $w && $PY narzedzia/model/model.py build/$w.json build/${w}_m.json 15000 2>&1 | grep "cień\|rror") & done; wait; python3 narzedzia/model/pakuj.py
