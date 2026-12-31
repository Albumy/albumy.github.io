# Albumy Field Kit

Five free tools for wedding photographers. Plan archive space, turn a client selection into a Lightroom search, deliver a gallery, price a job and review photo metadata.

**[Open the Field Kit](https://albumy.github.io/)** · [Download the offline ZIP](https://github.com/Albumy/albumy.github.io/archive/refs/heads/main.zip)

To work offline, extract the whole folder and open `index.html` in a modern browser. No build, account or dependencies required.

| Tool | What you can do |
| --- | --- |
| [Wedding photography storage calculator](https://albumy.github.io/wedding-photography-storage-calculator.html) | Estimate space per job, per year and across backup drives. Adjust retention and free space. Print the estimate. |
| [Lightroom favorites converter](https://albumy.github.io/lightroom-favorites-converter.html) | Drop folder paths, remove an export suffix, deduplicate selections and save a text list. |
| [Wedding gallery delivery checklist](https://albumy.github.io/wedding-gallery-delivery-checklist.html) | Track 20 steps from verifying originals to confirming the client download. Print a copy for each wedding. |
| [Wedding photography business toolkit](https://albumy.github.io/wedding-photography-business-toolkit.html) | Include editing time, overhead and transaction fees in a quote. Adapt three email templates. |
| [JPEG EXIF viewer](https://albumy.github.io/jpeg-exif-viewer.html) | Inspect exposure, camera, lens, dimensions and capture time when present. Flag a GPS pointer without displaying coordinates. |

## Work through an example

A studio shoots 24 weddings a year. For a typical wedding it keeps 3,200 originals averaging 35 MB each, 700 exports averaging 7 MB each and 10 GB of films. That makes 126.9 GB per wedding. With three years of retention, three copies and 20% of each drive kept free, it needs about **34.26 TB** total. Use decimal units and round up for actual drive purchases.

A client sends a selection like this.

```csv
Filename,Collection
DSC_1022-Edit.jpg,Portraits
DSC_1157-Edit.jpg,Ceremony
DSC_1022-Edit.jpg,Prints
```

Enter `-Edit` in the suffix field. The two unique terms are `DSC_1022 DSC_1157`. In Lightroom Classic, select the relevant folder in Library and use **Text → Filename → Contains**. Verify each result, especially for short or repeated file numbers. See [Adobe’s Library filter guide](https://helpx.adobe.com/lightroom-classic/help/finding-photos-catalog.html). This is a filename search aid. It cannot access a Lightroom catalog.

For quotes, divide labor plus expenses and allocated overhead by the fraction remaining after fees and target margin. For example, $3,110 in costs, a 3% fee and a 20% margin give a working price of $4,038.96 before taxes. Adjust for your own payment terms.

## Privacy and limits

- The tools run in your browser. They include no analytics, web fonts, third-party scripts or upload endpoints. Opening a hosted page sends ordinary page requests to the web host. Use the downloaded copy to work entirely offline.
- The checklist saves only checkmarks in browser storage when available. It holds one job at a time. Save a PDF before resetting. Some browsers restrict storage for local files.
- The converter accepts UTF-8 CSV, TSV or plain text up to 2 MB. Use a Filename header for multi-column exports. Names containing spaces may produce extra search matches.
- The reader accepts JPEGs up to 50 MB and scans selected standard EXIF fields. It does not edit images, remove metadata or inspect every way a file can contain location information.
- Clipboard and downloaded files remain under your control. Avoid sharing client files, names or private links in issues.

## Development

Use a modern browser or serve the project directory locally with `python3 -m http.server 8080 --bind 127.0.0.1`. Run the dependency-free tests with Node.js 20 or newer.

```sh
node --test tools.test.js
```

The five pages share `kit.css` and `app.js`. Pure calculations and text parsing live in `tools.js`. The bounded JPEG reader lives in `exif.js`. For static hosting, publish the project root, preserving relative paths. The included .nojekyll file supports GitHub Pages.

Contributions are welcome. Include a small synthetic fixture for an import or EXIF change. Check keyboard navigation and narrow screens before submitting.

## License and contact

[MIT](LICENSE) · [Albumy](https://albumy.pro/) · [support@albumy.pro](mailto:support@albumy.pro)

Lightroom is a trademark of Adobe. This independent toolkit is unaffiliated with Adobe.
