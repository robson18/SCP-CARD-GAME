# Versão para computador (Electron)

```bash
cd desktop
python3 ../tools/build.py && mkdir -p game && mv ../scp_card_game.html game/index.html
npm i -D @electron/packager@18.3.6
npx electron-packager . "SCP Card Game" --platform=win32 --arch=x64 --electron-version=33.4.11 --out=dist --overwrite --icon=icon.ico --ignore="^/dist" --ignore="node_modules"
```

Abre em tela cheia sem barra de menu; F11 alterna tela cheia; Ctrl+R/Ctrl+W ficam desligados; "Sair" no menu fecha o programa.
O progresso fica salvo na pasta de dados do programa (%APPDATA%\SCP Card Game no Windows).
