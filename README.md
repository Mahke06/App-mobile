# Moodwall
Application mobile Ionic / Vue / TypeScript. Après la connexion, le fil affiche
les publications les plus récentes en premier. Chaque membre peut publier,
modifier ou retirer ses messages, commenter et ajouter ou retirer son cœur.
Le profil permet de changer son pseudonyme, voir ses publications et se déconnecter.
Le pseudonyme affiché sur une publication correspond au moment de sa rédaction.

## Interface et données locales

L’interface propose un fil avec recherche par titre, texte et auteur, des avatars
à initiale, des favoris, un aperçu de rédaction, les profils des membres, une
page d’activité, des paramètres et une aide. La connexion propose aussi la
réinitialisation du mot de passe via Firebase Authentication.

Les favoris, le brouillon, la note personnelle du profil et le suivi de lecture
de l’activité sont enregistrés localement et séparés par compte. Ils ne sont pas
synchronisés entre appareils. Le thème clair, sombre ou système est une préférence
de l’appareil. Si le stockage local est indisponible, les données restent en mémoire
pendant la session. La note personnelle n’est pas un champ public du profil.

L’activité est calculée à partir des commentaires et réactions existants, sans
notifications push. « Voir plus » limite le nombre de cartes affichées ; les
abonnements Firestore continuent de charger les collections existantes. Aucun
changement de schéma, de règles ou d’index Firestore n’est nécessaire.

## Déployer sur Firebase Hosting

1. Dans la console du projet `s5-appli`, créer la base Firestore par défaut et activer les fournisseurs de connexion indiqués ci-dessous.
2. Renseigner `app/.env.local` et régler `VITE_USE_EMULATORS=false` pour la production.
3. Depuis la racine du dépôt, exécuter les commandes suivantes.

```bash
npm ci
npm --prefix app ci
npm --prefix app run build
npx firebase login
npx firebase deploy --only firestore,hosting --project s5-appli
```

4. Ouvrir l’adresse Hosting affichée par la commande. Vérifier que son domaine figure dans Authentication → Paramètres → Domaines autorisés. Tester une inscription puis une publication depuis le téléphone.

## Démarrage

Node >= 22.12. Depuis `app/` :

```bash
npm install
npm run dev
```

`app/.env.local` a été renseigné localement avec l'API key et le projectId du
`google-services.json` fourni (`s5-appli`). Il est ignoré par Git. Sur une nouvelle
machine, copier `.env.example` vers `.env.local` et renseigner ces valeurs.
L'`appId` Web est facultatif pour les services Auth et Firestore utilisés ici ;
ne pas y mettre l'identifiant Android. Pour le récupérer, enregistrer une app Web
sur le même projet dans les paramètres Firebase.

## Actions dans la console Firebase

1. Authentication → Méthodes de connexion : activer **E-mail/Mot de passe** et
   **Google**, avec une adresse de support pour Google.
2. Authentication → Paramètres → Domaines autorisés : ajouter `localhost` pour le
   développement et le domaine réel si l'app est hébergée. Pour un téléphone en
   navigateur, autoriser aussi l'hôte utilisé et respecter les exigences HTTPS.
3. Créer la base Cloud Firestore `(default)`.
4. Depuis la racine du dépôt, installer les outils puis déployer les règles :

```bash
npm install
npx firebase login
npx firebase deploy --only firestore --project s5-appli
```

Le projet est configuré localement ; ces opérations console et le déploiement ne
sont pas exécutés automatiquement. Une erreur de synchronisation du profil est
visible dans la console du navigateur ; la connexion Auth reste valide. Le profil
sera recréé lors de la prochaine entrée sur l'accueil.

## Android

L'identifiant Capacitor est `com.moodwall`, comme dans le JSON Firebase.
Depuis `app/`, avec Android Studio et le SDK Android installés :

```bash
npm run android:prepare
npx cap open android
```

Le script crée le projet Android si besoin, copie le fichier racine
`google-services.json`, active la dépendance Google du plugin puis synchronise.
Le template Capacitor applique Google Services lorsqu'il trouve le JSON.
Ne pas recopier aveuglément les blocs Gradle de la console dans le projet généré.

Pour Google natif, ajouter le **SHA-1** du certificat de signature dans les
paramètres Firebase de l'application Android (et le certificat Play en cas de
publication). Puis retélécharger `google-services.json` à la racine et relancer
`npm run android:prepare`. Le fichier fourni initialement n'a aucun client OAuth :
il doit être actualisé après cette configuration. Le plugin natif fournit le
jeton Google au SDK JavaScript pour que Firestore utilise la même session.
Android n'a pas été compilé en APK dans cet environnement.

## Base Firestore et vérification

Voir [la conversion de db.sql](firestore/README.md) : règles, fonctions TypeScript,
équivalent de la vue `reaction_by_post`, et script facultatif d'exemples.
`db.sql` reste conservé comme référence.

```bash
# Dans app/
npm run build
# À la racine, avec Java 21+ pour les émulateurs
npm run test:rules
```

Pour tester sans toucher au projet réel, démarrer à la racine :

```bash
npx firebase emulators:start --only auth,firestore --project demo-moodwall
```

Puis mettre dans `app/.env.local` : `VITE_USE_EMULATORS=true`,
`VITE_FIREBASE_PROJECT_ID=demo-moodwall`, et une API key de test non vide.
Redémarrer Vite après changement d'environnement. Sur appareil Android, définir
`VITE_EMULATOR_HOST` à l'adresse de la machine (par exemple `10.0.2.2` pour
l'émulateur Android). Le SDK Google natif utilise les vrais services Google ;
pour tester Google avec l'émulateur Auth, utiliser le navigateur.

L'ancien dossier `api/` n'est pas utilisé par Moodwall.
