# Albumy Field Kit

A couple sends you 80 favorites. The filenames all end in `-Edit.jpg`, and the files in Lightroom are RAWs. [Paste the list here](https://albumy.github.io/lightroom-favorites-converter.html), trim the extra bit and search for the photos together.

That’s one of eight tools you can use in your browser.

**[Open the Field Kit](https://albumy.github.io/)** · [Download all eight tools](https://github.com/Albumy/albumy.github.io/archive/refs/heads/main.zip)

## Before the wedding

- [Wedding pricing and emails](https://albumy.github.io/wedding-photography-business-toolkit.html) helps you include editing, travel and a second shooter in a quote. There are three emails you can edit, including one to sort out family photos.
- [Family photo list](https://albumy.github.io/family-photo-list.html) gives each group a time slot. Print it for the person calling out names or save a text copy to your phone.

## Back at the studio

- [Storage calculator](https://albumy.github.io/wedding-photography-storage-calculator.html) shows how much room a season of weddings takes on each drive, including the space you want to leave free.
- [Lightroom favorites converter](https://albumy.github.io/lightroom-favorites-converter.html) turns a gallery export into a filename search. Check the results for partial matches before you edit.
- [Wedding film calculator](https://albumy.github.io/wedding-film-bitrate-calculator.html) estimates the size of an export and how long it’ll take to upload. If you have the finished film, enter the file size directly.

## Before you send the link

- [JPEG EXIF viewer](https://albumy.github.io/jpeg-exif-viewer.html) shows camera settings and flags GPS tags. It leaves the photo alone and keeps the coordinates hidden.
- [Print crop preview](https://albumy.github.io/photo-print-crop-calculator.html) shows what an 8 × 10 would cut off. Try it with the actual JPEG or just the pixel dimensions.
- [Gallery delivery checklist](https://albumy.github.io/wedding-gallery-delivery-checklist.html) walks you through the guest link and downloads. You can tick off all 20 items on your phone or print the list.

## Comparing galleries

[Read the six-way comparison](https://albumy.github.io/wedding-gallery-comparison.html) or start with a specific question.

- [Pixieset vs Albumy](https://albumy.github.io/pixieset-vs-albumy.html) · The couple picked 40 photos. Which RAWs are they?
- [Pic-Time vs Albumy](https://albumy.github.io/pic-time-vs-albumy.html) · The gallery went out in May. The film is ready in June.
- [ShootProof vs Albumy](https://albumy.github.io/shootproof-vs-albumy.html) · The florist needs six photos. The couple gets all 800.
- [Zenfolio vs Albumy](https://albumy.github.io/zenfolio-vs-albumy.html) · Can you try a new gallery without moving your website?
- [Zno vs Albumy](https://albumy.github.io/zno-vs-albumy.html) · Did they approve the photos or the actual album?

## Using the tools offline

Unzip the download and open `index.html` in your browser. Keep the files together in the same folder. You don’t need an account, a server or a build step.

Photos and client lists stay in the browser. There are no analytics or upload endpoints. Only the delivery checklist saves progress between visits, and it keeps one set of checkmarks in browser storage. Save a PDF before you start another wedding. Email drafts and family lists are temporary, so copy anything you want to keep.

## Working on the code

Run `node --test tools.test.js` with Node.js 20 or newer. The calculations and filename parser are in `tools.js`. The JPEG metadata reader is in `exif.js`. The pages share `kit.css` and `app.js`.

If a file gives you trouble, include a made-up example when you open an issue. Please keep real names, wedding photos and gallery links private.

[MIT license](LICENSE) · [Albumy](https://albumy.pro/) · [support@albumy.pro](mailto:support@albumy.pro)

Lightroom is a trademark of Adobe. This project is independent of Adobe.
