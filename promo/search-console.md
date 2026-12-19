# Google Search Console: collegare tokenmath (passi per Ale)

Serve a: far sapere a Google che il sito esiste, inviargli la mappa delle pagine e vedere più avanti per quali ricerche compariamo.
Gratis, circa 5 minuti. Serve un account Google.

## 1. Aggiungi il sito
1. Apri https://search.google.com/search-console e accedi con il tuo account Google.
2. In alto a sinistra apri il menu delle proprietà → **Aggiungi proprietà**.
3. Scegli il riquadro a destra, **Prefisso URL** (non "Dominio": su `pages.dev` non possiamo modificare il DNS).
4. Scrivi esattamente: `https://tokenmath-cqw.pages.dev/` → **Continua**.

## 2. Verifica che il sito è tuo
1. Nella schermata di verifica apri **Tag HTML** (tra gli "Altri metodi di verifica").
2. Copia il tag che ti mostra, tipo `<meta name="google-site-verification" content="AbC123..." />`.
3. **Mandalo a Claude**: è un codice pubblico, non una password. Lo metto nel sito e faccio il deploy.
4. Quando ti scrivo che è online, torna su quella schermata e clicca **Verifica**. Se la chiudi per sbaglio, riaprila da Search Console → Impostazioni → Verifica della proprietà.

## 3. Invia la sitemap
1. Nel menu a sinistra: **Sitemap**.
2. In "Aggiungi una nuova sitemap" scrivi `sitemap-index.xml` → **Invia**.
3. Lo stato deve diventare "Riuscito" (a volte serve qualche ora).

## 4. (Facoltativo, accelera) Chiedi l'indicizzazione delle pagine principali
In alto, nella barra "Controlla qualsiasi URL", incolla una alla volta queste pagine e clicca **Richiedi indicizzazione**:
- `https://tokenmath-cqw.pages.dev/`
- `https://tokenmath-cqw.pages.dev/llm-api-cost-calculator/`
- `https://tokenmath-cqw.pages.dev/llm-vram-calculator/`
- `https://tokenmath-cqw.pages.dev/pricing/`

## Cosa aspettarsi
- Le prime pagine compaiono su Google in giorni o settimane, non subito.
- Dopo 2–4 settimane in **Rendimento** vedrai le prime ricerche ("impressioni"). Esportale (pulsante **Esporta**) e passale a Claude: servono a migliorare titoli e a scegliere i prossimi strumenti.
