# Esther Durojaye: portfolio

Personal portfolio site for an Infrastructure/DevOps engineer. Plain HTML, CSS and JavaScript, with no build step.

## Files

- `index.html`: page content and the contact form
- `style.css`: design, layout and responsive rules
- `script.js`: variable-font name animation, project pipeline animations and form submission

## Run locally

Open `index.html` in a browser. The contact form only sends from the deployed Netlify site.

## Deploy

Hosted on Netlify and connected to this GitHub repository. Every push to `main` redeploys the site automatically.

- Build command: none
- Publish directory: `.`

## Contact form

The form uses Netlify Forms (`data-netlify="true"`), with a honeypot field for spam. After the first deploy:

1. In Netlify, open the site's Forms section and confirm the `contact` form is listed.
2. Add a form submission email notification in the site's notification settings, with durojayeesther090@gmail.com as the recipient.

## Fonts

Roboto Flex (variable: weight and width), IBM Plex Sans and IBM Plex Mono, loaded from Google Fonts.
