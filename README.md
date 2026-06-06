# ◈ Calc — Smart Mobile Calculator

[![HTML5](https://img.shields.io/badge/HTML-5-orange?style=flat-square&logo=html5)](https://developer.mozilla.org/en-US/docs/Web/HTML)
[![CSS3](https://img.shields.io/badge/CSS-3-blue?style=flat-square&logo=css3)](https://developer.mozilla.org/en-US/docs/Web/CSS)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-yellow?style=flat-square&logo=javascript)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)](https://opensource.org/licenses/MIT)

**Calc** is a sleek, smart mobile calculator built entirely with vanilla web technologies. It combines a premium, high-fidelity responsive user interface (styled inside a sleek mobile device frame) with a robust scientific math parsing engine, interactive tactile feedback, local-storage calculation history, memory controls, and dynamic style themes.

---

## 🌟 Key Features

*   **📱 Authentic Mobile Frame Layout**: Fits perfectly on desktops within a mock mobile phone viewport, and seamlessly transitions to a full-screen layout on mobile devices.
*   **🎨 Dynamic Theme Switcher**: Toggle instantly between three premium, hand-crafted visual modes:
    *   **Dark Nebula**: HSL-tailored slate-purple background with subtle accent glows.
    *   **Pristine Light**: High-contrast, clean minimalist layout with violet accents.
    *   **AMOLED Black**: True black theme designed to save power on OLED displays.
*   **⚡ Smart Math & Parsing Engine**:
    *   Evaluates complex expressions featuring nested parentheses, fractions, percentages, powers (`xʸ`), and factorials (`n!`).
    *   Supports scientific math functions: sine (`sin`), cosine (`cos`), tangent (`tan`), square root (`√`), common logarithms (`log`), and natural logarithms (`ln`).
    *   Includes mathematical constants: Pi (`π`) and Euler's number (`e`).
    *   Correctly parses **implicit multiplication** (e.g., `2(3+4)` becomes `2*(3+4)`).
    *   Intelligently handles unmatched brackets by **auto-closing parentheses** before evaluating.
*   **🕰️ Calculation History Drawer**: Tap the history icon to slide open a drawer containing your past calculations. Selecting an entry loads the result directly back into your expression buffer. Clear all logs with one tap.
*   **💾 Dedicated Memory Registers**: Professional memory features (`MC`, `MR`, `MS`, `M+`, `M-`) that save and load memory flags and store values persistently.
*   **🎹 Comprehensive Keyboard Support**: Input equations directly from your physical keyboard. Binds include:
    *   `Enter` $\rightarrow$ Evaluate expression (`=`)
    *   `Backspace` $\rightarrow$ Remove last character (`⌫`)
    *   `Escape` $\rightarrow$ All Clear (`AC`)
    *   Standard numeric, operational, bracket, and dot keys.
*   **✨ Premium Interactions**:
    *   **Tactile Ripple Effects**: Clicking or tapping buttons generates beautiful, fluid radial ripples radiating from the cursor contact point.
    *   **Responsive Typography**: The result display automatically shrinks font sizes for longer equations to prevent clipping and layout breaks.
    *   **Live StatusBar Clock**: Keeps track of real-world time at the top of the mobile device frame.
    *   **Fluid Animations**: Features custom CSS keyframe animations for the logo boot splash screen, status bar, and sliding drawers.

---

## 🛠️ File Structure

The project has a lightweight, modular file structure:

```
task-2/
├── index.html   # Semantic HTML5 layout, icon SVGs, and DOM structure
├── style.css    # Responsive styles, theme token definitions, and keyframes
├── script.js    # Math compiler engine, layout controllers, and event binders
└── README.md    # Documentation file
```

---

## 🚀 How to Run Locally

Since this app is built purely with standard web technologies, there are no dependencies to download or build processes to compile.

### Option 1: Direct Execution
1. Double-click the [index.html](file:///c:/Users/HP/Desktop/WebDevelopment/SkillCraft%20Internship/task-2/index.html) file inside your directory.
2. It will open instantly in your default web browser.

### Option 2: Run a Local Dev Server (Recommended)
Running through a local server ensures persistent storage APIs (`localStorage`) run reliably across all browsers.

*   **VS Code Live Server**: If you use VS Code, right-click `index.html` and click **"Open with Live Server"**.
*   **Python**: Open your terminal in this directory and execute:
    ```bash
    python -m http.server 8000
    ```
    Then, navigate to `http://localhost:8000` in your browser.
*   **Node.js (npx)**: Run a quick-reload server:
    ```bash
    npx serve .
    ```

---

## 📝 Under the Hood: Tech Stack & Implementation

### 1. The Parser Engine (`Engine` Class)
The calculator relies on a structured, multi-pass sanitizer before executing evaluations:
*   Standardizes symbols (e.g., converting `×` to `*`, `÷` to `/`, `−` to `-`).
*   Prepares function blocks by mapping keywords (`sin`, `cos`, `tan`, `sqrt`, `log`, `ln`) to their corresponding native `Math` methods.
*   Injects multiplication tokens for implicit operations using regular expressions (e.g. `(\d)([a-zA-Z(])`).
*   Implements an iterative algorithm for calculating integer factorials.

### 2. State & State Persistence
All client variables are tracked inside the `Calc` controller instance:
*   **Calculation History** and **Active Themes** are synchronized instantly with browser `localStorage` on modifications. This allows user configuration to survive page reloads and tab restarts.
*   **Active Memory Registers** update the visually highlighted `MEM` badge.

### 3. Styling & Modern Transitions
*   Uses a CSS Variable token design system (`--bg`, `--surface`, `--accent`, `--border`, etc.) to switch visual themes dynamically by updating the `body` class (`theme-dark`, `theme-light`, `theme-amoled`).
*   Employs custom bezier curves (`cubic-bezier(0.25, 0.46, 0.45, 0.94)`) and sliding transitions to give drawer systems and buttons a premium native feel.
*   Fully optimized viewport sizing with `dvh` (Dynamic Viewport Height) for perfect alignment on modern iOS and Android mobile web browsers.
