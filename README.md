# 🎯 BountyRadar — Self-Hosted Bug Bounty Program Finder

<p align="center">
  <strong>Find the best self-hosted bug bounty programs with rewards, swag, hall of fame, and low competition.</strong>
</p>

<p align="center">
  <a href="#features">Features</a> •
  <a href="#live-demo">Live Demo</a> •
  <a href="#screenshots">Screenshots</a> •
  <a href="#usage">Usage</a>
</p>

---

## ✨ Features

🔍 **59+ Curated Programs** — Self-hosted bug bounty programs from Google, Apple, Microsoft, Mozilla, Signal, Tor, and more

🎛️ **Smart Filters**
- 💰 Pays Money | 🎁 Swag | 🏆 Hall of Fame
- 🟢 Low | 🟡 Medium | 🔴 High Competition
- 🌐 Web App | 📡 API | 📱 Mobile | 🔥 Wildcard | 💻 Desktop

🔍 **Google Dork Recon Tool** — Click "Dork It" on any program card to generate 15 recon dorks:
- Subdomain enumeration, Login pages, Admin panels
- API endpoints, Exposed files, GitHub leaks
- Open redirects, File uploads, Subdomain takeovers

🔥 **Discover New Programs** — 75+ Google dorks organized in 5 categories to find hidden self-hosted programs:
- 💰 Reward Programs | 📋 Disclosure Pages
- 🎁 Swag & HoF | 🌍 Regional | ⚡ Advanced

## 🛠️ Tech Stack

- Pure HTML, CSS, JavaScript — No frameworks, no build step
- Dark hacker theme with glassmorphism & neon accents
- Fully responsive design
- Zero dependencies

## 🚀 Usage

```bash
git clone https://github.com/YOUR_USERNAME/BountyRadar.git
cd BountyRadar
# Open index.html directly in browser, or:
python3 -m http.server 8080
```

## 📁 Structure

```
├── index.html      # Main page
├── style.css       # Dark theme design system
├── programs.js     # Curated program database + dork templates
├── app.js          # Filters, search, sorting, dork tool
└── README.md
```

## 🤝 Contributing

Found a self-hosted program that should be listed? Open a PR and add it to `programs.js`!

## ⚠️ Disclaimer

This tool is for **educational and authorized security research** only. Always follow the rules and scope of each program. Not affiliated with any listed program.

## 📜 License

MIT License — Built with 🔥 by **Elliot Jr**
