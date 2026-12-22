"""Versões da app dos vinis: Casa (a da mulher do Cayus) e Testes.

Regra do Cayus (20/12/2026): tudo o que é novo entra primeiro na versão de Testes
e só passa para a de Casa com o sim dele. As duas vivem no mesmo site, e o telemóvel
guarda dados e cache por site, por isso a de Testes usa outros nomes de base de dados,
de chaves e de cache: nunca toca nos discos da versão de Casa.

Como se corre (raiz do repo):
  python3 tools/vinis_versoes.py teste      # copia Casa -> Testes (recomeçar a versão de testes)
  python3 tools/vinis_versoes.py promover   # copia Testes -> Casa (só com o sim do Cayus)
  python3 tools/vinis_versoes.py verificar  # confirma que as duas estão separadas e iguais no resto
"""
import os
import re
import shutil
import sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CASA = os.path.join(RAIZ, "v-oljj43beuj")
TESTE = os.path.join(RAIZ, "t-q7m2xk9vbe")
TEXTO = (".html", ".js", ".webmanifest")
GRANDES = ("opencv.js", "heic2any.min.js", "zxing.min.js")  # bibliotecas de fora: copiadas tal e qual

# (como está na Casa, como fica nos Testes)
TROCAS = [
    ("indexedDB.open('vinis',", "indexedDB.open('teste-vinis',"),
    ("'vinis-gemini-modelo'", "'teste-vinis-gemini-modelo'"),
    ("'vinis-gemini'", "'teste-vinis-gemini'"),
    ("'vinis-rapido'", "'teste-vinis-rapido'"),
    ("'vinis-copia'", "'teste-vinis-copia'"),
    ("'vinis-po'", "'teste-vinis-po'"),
    ("const CACHE = 'vinis-v", "const CACHE = 'teste-vinis-v"),
    ("<title>Os meus vinis</title>", "<title>Vinis (testes)</title>"),
    ("<h1>Os meus vinis</h1>", "<h1>Os meus vinis <small style=\"font-size:.5em;background:#8a3b12;color:#fff;padding:2px 8px;border-radius:8px;vertical-align:middle\">TESTES</small></h1>"),
    ('<meta name="theme-color" content="#2340a8">', '<meta name="theme-color" content="#8a3b12">'),
    ('<meta name="apple-mobile-web-app-title" content="Vinis">', '<meta name="apple-mobile-web-app-title" content="Vinis T">'),
    ('"name": "Os meus vinis"', '"name": "Vinis (testes)"'),
    ('"short_name": "Vinis"', '"short_name": "Vinis T"'),
    ('"background_color": "#2340a8"', '"background_color": "#8a3b12"'),
    ('"theme_color": "#2340a8"', '"theme_color": "#8a3b12"'),
]


def trocar(txt, para_teste):
    for casa, teste in TROCAS:
        a, b = (casa, teste) if para_teste else (teste, casa)
        txt = txt.replace(a, b)
    return txt


def versao_cache(pasta):
    m = re.search(r"const CACHE = '(?:teste-)?vinis-v(\d+)'", open(os.path.join(pasta, "sw.js"), encoding="utf-8").read())
    return int(m.group(1)) if m else None


def copiar(origem, destino, para_teste):
    os.makedirs(destino, exist_ok=True)
    for nome in sorted(os.listdir(origem)):
        o, d = os.path.join(origem, nome), os.path.join(destino, nome)
        if os.path.isdir(o):
            continue
        if nome.endswith(TEXTO) and nome not in GRANDES:
            txt = open(o, encoding="utf-8").read()
            open(d, "w", encoding="utf-8", newline="").write(trocar(txt, para_teste))
        else:
            shutil.copyfile(o, d)
    print(f"copiado: {os.path.basename(origem)} -> {os.path.basename(destino)}")


def verificar():
    erros = []
    for pasta in (CASA, TESTE):
        if not os.path.exists(os.path.join(pasta, ".nao-indexar")):
            erros.append(f"{os.path.basename(pasta)}: falta .nao-indexar (endereço secreto)")
    t = open(os.path.join(TESTE, "index.html"), encoding="utf-8").read()
    s = open(os.path.join(TESTE, "sw.js"), encoding="utf-8").read()
    for proibido in ["indexedDB.open('vinis',", "'vinis-gemini'", "'vinis-copia'", "'vinis-rapido'", "'vinis-po'"]:
        if proibido in t:
            erros.append(f"Testes usa dados da Casa: {proibido}")
    if "'teste-vinis-v" not in s:
        erros.append("Testes usa a cache da Casa")
    for pasta in (CASA, TESTE):
        sw = open(os.path.join(pasta, "sw.js"), encoding="utf-8").read()
        if "startsWith" not in sw:
            erros.append(f"{os.path.basename(pasta)}/sw.js apaga caches da outra versão")
    # tirando as trocas, Testes == Casa? (só informa: é normal haver diferenças em curso)
    difer = []
    for nome in sorted(os.listdir(TESTE)):
        o, d = os.path.join(CASA, nome), os.path.join(TESTE, nome)
        if not os.path.isfile(d) or nome.startswith('.'):
            continue
        if not os.path.exists(o):
            difer.append(f"{nome} (só nos Testes)")
        elif nome.endswith(TEXTO) and nome not in GRANDES:
            if trocar(open(o, encoding="utf-8").read(), True) != open(d, encoding="utf-8").read():
                difer.append(nome)
        elif open(o, "rb").read() != open(d, "rb").read():
            difer.append(nome)
    print("diferenças em curso (Testes vs Casa):", ", ".join(difer) if difer else "nenhuma")
    for e in erros:
        print("ERRO", e)
    print("OK" if not erros else "FALHOU")
    return 1 if erros else 0


def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    if cmd == "teste":
        copiar(CASA, TESTE, True)
        open(os.path.join(TESTE, ".nao-indexar"), "w").write("App privada (testes dos vinis): nunca pôr no sitemap, robots nem links.\n")
    elif cmd == "promover":
        vc, vt = versao_cache(CASA), versao_cache(TESTE)
        if vt is None or vc is None or vt <= vc:
            print(f"ERRO: a cache dos Testes (v{vt}) tem de ser maior do que a da Casa (v{vc}), senão o iPhone dela não recebe a versão nova. Subir CACHE em t-.../sw.js.")
            return 1
        copiar(TESTE, CASA, False)
    elif cmd == "verificar":
        return verificar()
    else:
        print(__doc__)
        return 1
    return verificar()


if __name__ == "__main__":
    sys.exit(main())
