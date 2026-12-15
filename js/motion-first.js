// Establish the first paint before the image is decoded. Fail open on script failure.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
    document.documentElement.dataset.lid='closed';
    addEventListener('load', () => {
        if (!document.documentElement.hasAttribute('data-case-ready')) delete document.documentElement.dataset.lid;
    },{once:true});
}