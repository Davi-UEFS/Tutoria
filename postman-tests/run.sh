#!/usr/bin/env bash
set -euo pipefail

script_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
base_url=http://127.0.0.1:8081

if ! curl --fail --silent "$base_url/actuator/health/readiness" > /dev/null; then
  echo "Inicie o banco de API e o backend com o perfil api (porta 8081)." >&2
  exit 1
fi

shopt -s nullglob
collections=("$script_dir"/collections/*.postman_collection.json)
if [ ${#collections[@]} -eq 0 ]; then
  echo "Nenhuma coleção do Postman encontrada." >&2
  exit 1
fi

for collection in "${collections[@]}"; do
  # As coleções existentes usam os dois nomes; o ambiente tem precedência.
  npx --yes newman run "$collection" \
    --env-var "baseUrl=$base_url" \
    --env-var "base_url=$base_url"
done
