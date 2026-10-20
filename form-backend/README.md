# Formulaire bêta → Google Sheet

Le formulaire du site (`src/components/Waitlist.astro`) envoie chaque inscription à un
script Google Apps Script (`apps-script.gs`), qui ajoute une ligne dans le Google Sheet
« Nexum — inscriptions bêta ».

## Mise en place (une seule fois)

1. Ouvrir le Google Sheet, puis **Extensions → Apps Script**.
2. Remplacer tout le contenu de `Code.gs` par celui de `apps-script.gs`, puis enregistrer.
3. **Déployer → Nouveau déploiement** → type **Application Web** :
   - Exécuter en tant que : **Moi**
   - Qui a accès : **Tout le monde**
4. Autoriser l'accès au tableur quand Google le demande.
5. Copier l'URL de l'application Web (elle finit par `/exec`) et la mettre dans la variable
   du dépôt `PUBLIC_FORM_ENDPOINT` (Settings → Secrets and variables → Actions → Variables),
   puis relancer le workflow **Deploy**.

## Modifier le script

Après une modification, **Déployer → Gérer les déploiements → ✏️ → Version : Nouvelle version**.
L'URL reste la même ; un « Nouveau déploiement » en créerait une autre.

## Tester en local

```sh
PUBLIC_FORM_ENDPOINT="https://script.google.com/macros/s/…/exec" npm run dev
```

Les lignes de test sont à supprimer à la main dans le tableur.
