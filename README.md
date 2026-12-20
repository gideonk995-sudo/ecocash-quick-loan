# Purple six-page educational application demo

**Important:** This is an independent educational demonstration. It is not an official EcoCash website, product, loan application, or financial service. EcoCash Zimbabwe's official website states that it does not provide loans. Do not collect real identity, banking, or payment information, and do not represent this demo as an EcoCash service.

## Run locally
Requires Node.js 18 or newer.

```bash
npm start
```
Open `http://localhost:3000`.

## Deploy on Render
1. Upload these files to the root of a GitHub repository.
2. Create a new Render Web Service from that repository.
3. Render can use `render.yaml`, or use `npm install` as build command and `npm start` as start command.
4. Optional Telegram notifications: set `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` as environment variables in Render. Do not put secrets in source files.
5. Test with fictional data only.

## Telegram events
- `application_started`: first-page Start Application action.
- `information_submitted`: page-four Submit Information action.
- `application_submitted`: page-five Submit Application action.

The browser shows no claim of successful Telegram delivery. The server responds with `telegramDelivered: true` only when Telegram confirms delivery; otherwise it returns false.

## Included workflow
Six pages, USD sample calculator, Zimbabwe (+263) default phone code, four editable numeric-only project-number boxes, six numeric reference boxes, 120-second demonstration countdown, and completion screen.

## Logo and attribution
The header displays the EcoCash logo image hosted by Wikimedia Commons: https://commons.wikimedia.org/wiki/File:EcoCash.png. The Commons file page identifies EcoCash Holdings as the author and lists the image under CC BY-SA 4.0. Credit: EcoCash Holdings / Wikimedia Commons. License: https://creativecommons.org/licenses/by-sa/4.0/. The logo is loaded from Wikimedia's image host, so the deployed site needs an internet connection to display it. Its use does not imply endorsement or affiliation. The demo must remain clearly labelled as independent and unofficial.
