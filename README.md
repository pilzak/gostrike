# GOSTRIKE server

Hra pro víc hráčů v prohlížeči. Kdo má adresu, hraje. Nikdo se nepřihlašuje.

## Jak ho spustit na Render.com

[![Nasadit na Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/pilzak/gostrike)

Klikni na tlačítko, nebo postupuj ručně:

1. Na render.com se přihlas přes GitHub a zvol **New > Blueprint**.
2. Vyber repozitář a do pole `OWNER_KEY` napiš svoje heslo majitele (aspoň 8 znaků).
3. Potvrď a počkej, až se server spustí. Adresu ukáže Render nahoře na stránce služby.

## Majitel hry

Otevři adresu hry s `#majitel` na konci a zadej heslo z `OWNER_KEY`.
Pak máš nekonečno coinů a můžeš jmenovat adminy. Prohlížeč si to pamatuje.

## Zkouška na vlastním počítači

`OWNER_KEY=moje-heslo go run .` a otevři http://localhost:8080
