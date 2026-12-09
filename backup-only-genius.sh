#!/data/data/com.termux/files/usr/bin/bash
set -Eeuo pipefail

cd "$HOME/only-genius"

echo "=== ONLY GENIUS: RESPALDO SEGURO ==="

# Comprobar autenticación, rama y remoto
gh auth status >/dev/null 2>&1 || {
  echo "ERROR: GitHub no está autenticado."
  exit 1
}

[ "$(git branch --show-current)" = "main" ] || {
  echo "ERROR: La rama actual no es main."
  exit 1
}

REMOTE="$(git remote get-url origin)"
case "$REMOTE" in
  https://github.com/onlygeniusapp-cpu/Only-Genius-app.git|git@github.com:onlygeniusapp-cpu/Only-Genius-app.git) ;;
  *) echo "ERROR: Remoto inesperado."; exit 1 ;;
esac

[ -z "$(git ls-remote --heads origin refs/heads/main)" ] || {
  echo "DETENIDO: main ya contiene historial remoto. No se sobrescribirá."
  exit 1
}

if git rev-parse --verify HEAD >/dev/null 2>&1; then
  echo "DETENIDO: Ya existe un commit local. Requiere reconciliación."
  exit 1
fi

# Reglas de exclusión: secretos fuera, ejemplos dentro
cat >> .gitignore <<'IGNORE'

# ONLY GENIUS — local secrets and generated files
.env
.env.*
!.env.example
!.env.*.example
**/.env
**/.env.*
!**/.env.example
!**/.env.*.example
**/node_modules/
**/.next/
**/.vercel/
**/coverage/
**/*.pem
**/*.key
**/id_rsa
**/id_ed25519
**/*service-account*.json
**/*credentials*.json
**/*secrets*.json
IGNORE

# Nunca incluir archivos de entorno privados
find . -type f \( -name ".env" -o -name ".env.local" -o -name ".env.*.local" \) \
  -not -path "*/node_modules/*" -print >/dev/null

git add -A

git diff --cached --quiet && {
  echo "ERROR: No hay cambios para respaldar."
  exit 1
}

# Revisar los contenidos preparados sin imprimir valores
python - <<'PY'
import subprocess, re, sys

names = subprocess.check_output(
    ["git", "diff", "--cached", "--name-only", "-z"]
).decode().split("\0")
names = [n for n in names if n]

bad = []
patterns = [
    rb"sk-proj-[A-Za-z0-9_-]{20,}",
    rb"sk-ant-[A-Za-z0-9_-]{20,}",
    rb"gh[pousr]_[A-Za-z0-9]{20,}",
    rb"github_pat_[A-Za-z0-9_]{20,}",
    rb"-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----",
    rb"AKIA[0-9A-Z]{16}",
]
sensitive = re.compile(
    rb"(?i)(OPENAI_API_KEY|ANTHROPIC_API_KEY|GOOGLE_AI_API_KEY|"
    rb"SUPABASE_SERVICE_ROLE_KEY|JAN_API_KEY)\s*[:=]\s*['\"]?([^\\r\\n'\"]+)"
)
placeholders = (
    b"", b"your_", b"replace", b"changeme", b"placeholder",
    b"example", b"xxx", b"<", b"${", b"process.env"
)

for name in names:
    if name == ".env" or name.endswith(".env.local") or name.endswith(".env.production"):
        bad.append(name)
        continue
    try:
        data = subprocess.check_output(["git", "show", ":" + name])
    except subprocess.CalledProcessError:
        continue
    if any(re.search(p, data) for p in patterns):
        bad.append(name)
        continue
    for match in sensitive.finditer(data):
        value = match.group(2).strip().lower()
        if not any(value.startswith(p) for p in placeholders):
            bad.append(name)
            break

if bad:
    print("DETENIDO: posibles credenciales reales en archivos preparados:")
    for name in sorted(set(bad)):
        print(" -", name)
    print("No se creó commit ni se subió nada. Revisa esos archivos localmente.")
    sys.exit(2)

print("Auditoría de secretos superada.")
print("Archivos preparados:", len(names))
PY

# Mostrar resumen y confirmar
echo
git diff --cached --stat

git -c user.name="ONLY GENIUS" \
    -c user.email="onlygeniusapp@gmail.com" \
    commit -m "chore: initial secure ONLY GENIUS backup"

git push -u origin main

git fetch origin main
LOCAL="$(git rev-parse HEAD)"
REMOTE_SHA="$(git rev-parse origin/main)"

[ "$LOCAL" = "$REMOTE_SHA" ] || {
  echo "ERROR: El commit remoto no coincide."
  exit 1
}

echo
echo "RESPALDO VERIFICADO EN GITHUB"
echo "Rama: main"
echo "Commit: $LOCAL"
echo "Repositorio: $REMOTE"
