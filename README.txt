FIT SHUFFLE — 2D OUTFIT STUDIO
==============================

This version intentionally removes the 3D mannequin, 3D clothing preview, Three.js, rotating video capture, and video-detail workflow. Each clothing item supports one image plus written details. The outfit studio lets you add photos to a moodboard, move them, resize them, and save the outfit.

FILES
-----
index.html   App structure
style.css    Responsive phone-first styling
app.js       Wardrobe, local storage, outfit board, saved outfits, backup

RUN ON YOUR COMPUTER
--------------------
1. Extract the ZIP.
2. Open the extracted FitShuffle-2D folder in VS Code.
3. Choose Terminal > New Terminal.
4. Run: python -m http.server 8000
   If python is not recognized on Windows, try: py -m http.server 8000
5. Open http://localhost:8000 in your browser.

PUBLISH ON GITHUB PAGES
-----------------------
1. Create/open a GitHub repository.
2. Upload index.html, style.css, app.js, and README.txt directly into the repository root.
3. In Settings > Pages, choose Deploy from a branch, branch main, folder /(root), then Save.
4. Open the published Pages URL on your phone.

PHONE TESTING FROM A COMPUTER
-----------------------------
If testing on the same Wi-Fi before publishing, run the server and open the computer's local IPv4 address with :8000 on your phone. The computer and phone must be on the same network and firewall must allow the connection.

DATA / BACKUPS
--------------
Wardrobe photos are resized to a maximum of 1100 px and compressed before saving. Data is stored in this browser's localStorage on this device. It is not automatically synced between your computer and phone. Click the top-right arrow button to export a JSON backup. To import, right-click the arrow button on a computer, or use Ctrl+Shift+I / Cmd+Shift+I and choose a backup file. Import replaces the current wardrobe and saved outfits after confirmation.

LIMITATIONS
-----------
- No 3D model, mannequin, garment simulation, or video capture.
- The board is a 2D moodboard, not a virtual try-on system.
- Data remains on the current browser/device unless you manually export and import a backup.
- Browser storage is limited; if you add many high-resolution photos, export a backup and use smaller photos.
- On GitHub Pages, the app files are public. Do not upload personal or sensitive photos to the repository. Clothing photos added inside the app are stored in that browser, not in the repository.


BACKGROUND CUTOUT
When you add or edit a clothing item, use “Remove background”. It uses a simple local edge-connected colour remover; it does not upload your image. It works best with a plain background that contrasts with the clothing. Adjust Removal strength if needed, and use Undo cutout if it removes parts of the item. Complex photos may need a dedicated image editor or AI background remover. Transparent PNG cutouts are supported in the wardrobe and outfit board.
