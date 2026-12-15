# PixelMill

[![Tests](https://github.com/MustafaSoyy/pixelmill/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/MustafaSoyy/pixelmill/actions/workflows/test.yml)

**[Open the studio ↗](https://mustafasoyy.github.io/pixelmill/)** · [Pixel pipeline](engine.mjs) · [Worker](worker.mjs) · [Tests](engine.test.mjs)

A browser image editor with six looks, a split preview, RGB histograms and portable JSON recipes. Processing runs in a Web Worker. The application sends no image data to a server.

[![PixelMill in Chrome](https://github.com/MustafaSoyy/MustafaSoyy/raw/refs/heads/main/pixelmill.png)](https://mustafasoyy.github.io/pixelmill/)

## First edit

1. Load the procedural Alpine dusk sample or drop a JPEG, WebP or PNG.
2. Choose **Glacier**, adjust exposure and try **Sharpen**. Expand the kernel inspector to see the coefficients.
3. Move Compare across the preview. It affects only the preview. Export PNG always writes the full edited working image.
4. Save a recipe, choose another image and load the recipe to repeat the adjustments.

## How the renderer works

The app decodes a single frame and scales the longest edge to at most 2048 pixels. The worker keeps the source buffer and applies each new recipe to the original working pixels. Repeated adjustments do not accumulate rounding errors.

| Stage | Implementation |
| --- | --- |
| Spatial filter | 3 × 3 kernels with replicated borders. Emboss adds an offset of 96. |
| Tone | Weighted RGB luminance, saturation, exposure gain, midpoint contrast and red/blue warmth |
| Mix | Interpolate between source and edit, clamp to 8-bit RGB and preserve alpha |
| Histogram | 256 bins per color channel, logarithmic display, fully transparent pixels excluded |

Only one render runs at a time. A pending update replaces obsolete requests and generation numbers prevent stale results from painting. The history stores up to 60 small settings snapshots. Opening an image keeps the look and clears the edit history.

## Constraints

Files are limited to 20 MiB. The browser must decode the original before downsampling, so very large source dimensions can still exhaust memory. Export uses working resolution. Camera metadata and animation are not retained. Filters operate on encoded RGB channel values and are intended for creative edits.

## Example recipe

```json
{"filter":"Sharpen","exposure":5,"contrast":12,"saturation":10,"warmth":-20,"mix":70}
```

Recipes accept only known filter names and integer controls from −100 to 100. Mix is 0–100. Tests cover alpha preservation, border handling, invalid recipes and transparent histogram samples.

## Run locally

Use Python 3 for a local static server and Node.js 22+ for tests. Run these commands from the repository root. No package installation is required.

```sh
node --test
python -m http.server 8000 --bind 127.0.0.1
```

Open [localhost](http://127.0.0.1:8000/). Use HTTP so the browser can load the JavaScript modules. The UI, computation engine and tests are separate files.
