/* Vortex Study 41.6 — server di sincronizzazione predefinito (FACOLTATIVO).
   Se compili qui indirizzo e token del tuo Worker, su ogni dispositivo basterà scrivere nome profilo e password (niente da incollare).
   ATTENZIONE: questo file è pubblico come tutto il sito. Il token dentro permette a chiunque di salvare dati cifrati sul TUO server (non di leggere quelli degli altri:
   l'identificativo del profilo dipende dalla password). Se non vuoi questo, lascia vuoto: l'indirizzo e il token si inseriscono a mano una volta per dispositivo. */
window.VS_SYNC_DEFAULT = { url: 'https://bitter-lab-755f.vortexdigitalinnovation.workers.dev', token: '' };   // 41.27: solo l'indirizzo (non è un segreto). Il token NON va qui: è pubblico come tutto il sito.
