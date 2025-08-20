/**
 * Image Comparator using MS-SSIM only
 * Simplified to compute multi-scale SSIM similarity between two images.
 */
export class ImageComparator {
    /**
     * Compare two images using MS-SSIM
     * @param {HTMLImageElement} generatedImage
     * @param {HTMLImageElement} referenceImage
     * @returns {Promise<Object>} Comparison results
     */
    async compareImages(generatedImage, referenceImage) {
        try {
            console.log('🔄 Starting MS-SSIM image comparison...');

            // Load ssim.js (ESM build)
            const mod = await import('https://esm.run/ssim.js');
            const ssimLib = mod.default || mod.ssim || mod;
            if (!ssimLib) throw new Error('ssim.js library not available');
            console.log('✅ ssim.js loaded successfully');

            // Ensure both images are loaded
            await Promise.all([
                this.ensureImageLoaded(referenceImage),
                this.ensureImageLoaded(generatedImage)
            ]);

            // Resize helper
            const toImageData = (img, w, h) => {
                const c = document.createElement('canvas');
                c.width = w;
                c.height = h;
                const ctx = c.getContext('2d');
                ctx.drawImage(img, 0, 0, w, h);
                return ctx.getImageData(0, 0, w, h);
            };

            // Wrapper for single-scale SSIM
            const singleSSIM = (a, b) => {
                try {
                    const r = ssimLib(a, b);
                    return (r && (r.mssim ?? r.ssim ?? r)) ?? 0;
                } catch (e) {
                    console.warn('singleSSIM error', e);
                    return 0;
                }
            };

            // Multi-scale SSIM implementation
            const computeMSSSIM = (imgA, imgB, baseW, baseH, scales = 5) => {
                const weights = [0.0448, 0.2856, 0.3001, 0.2363, 0.1333].slice(0, scales);
                let prod = 1;
                const perScale = [];

                for (let i = 0; i < scales; i++) {
                    const w = Math.max(1, Math.floor(baseW / Math.pow(2, i)));
                    const h = Math.max(1, Math.floor(baseH / Math.pow(2, i)));
                    const s = singleSSIM(toImageData(imgA, w, h), toImageData(imgB, w, h));
                    perScale.push(s);
                    prod *= Math.pow(Math.max(1e-12, s), weights[i]);
                }
                return { ms_ssim: prod, perScale };
            };

            // Use natural image size as base
            const baseW = Math.min(referenceImage.naturalWidth || referenceImage.width,
                                   generatedImage.naturalWidth || generatedImage.width);
            const baseH = Math.min(referenceImage.naturalHeight || referenceImage.height,
                                   generatedImage.naturalHeight || generatedImage.height);

            // Compute MS-SSIM
            const result = computeMSSSIM(referenceImage, generatedImage, baseW, baseH, 5);

            // Convert score
            const similarity = parseFloat((result.ms_ssim * 100).toFixed(2));

            console.log(`✅ MS-SSIM similarity: ${similarity}%`);

            return {
                similarity: similarity,   // percentage similarity
                ms_ssim: result.ms_ssim,  // raw MS-SSIM score [0–1]
                perScale: result.perScale // per-scale breakdown
            };
        } catch (error) {
            console.error('❌ MS-SSIM comparison failed:', error);
            throw new Error(`Image comparison failed: ${error.message}`);
        }
    }

    /**
     * Ensure image is fully loaded
     */
    ensureImageLoaded(img) {
        return new Promise((resolve, reject) => {
            if (img.complete && img.naturalHeight !== 0) {
                resolve(img);
            } else {
                img.onload = () => resolve(img);
                img.onerror = () => reject(new Error('Failed to load image'));
            }
        });
    }
}
