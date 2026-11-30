// Ícones e cores dos elementos da Ficha Shinobi (traço fino, num quadro 24x24).
// As cores também viram a cor de destaque (--ac) da ficha quando o elemento muda.
(function () {
    const colors = {
        "Fogo": "#E2471F",
        "Vento": "#3E9B6E",
        "Raio": "#7A4FD1",
        "Terra": "#9A6A35",
        "Água": "#2B6FD6",
        "Gelo": "#3BA7C9",
        "Madeira": "#5E7F2E",
        "Lava": "#C2361B",
        "Tempestade": "#4B5FC7",
        "Areia": "#B88A3E",
        "Cristal": "#B04FA8",
        "Explosão": "#D9771A",
        "Vapor": "#7C8A99"
    };

    const paths = {
        "Fogo": '<path d="M12 3c.8 3.6 5 5.2 5 10a5 5 0 0 1-10 0c0-2.6 1.4-3.8 2-5.4.9 1.4 1.6 2.4 2.6 2.6C12.2 8 11.2 5.6 12 3z"/>',
        "Água": '<path d="M12 3s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11z"/><path d="M9 15.2c1 .9 2 .9 3 0s2-.9 3 0"/>',
        "Terra": '<path d="M3 19 9.5 8l3.5 6 2.5-4L21 19z"/><path d="M8 19l1.5-3"/>',
        "Vento": '<path d="M3 9h11a3 3 0 1 0-3-3"/><path d="M3 15h14a3 3 0 1 1-3 3"/><path d="M3 12h8"/>',
        "Raio": '<path d="M13 3 5.5 13.5h6L10 21l8.5-11h-6z"/>',
        "Gelo": '<path d="M12 3v18"/><path d="M4.2 7.5l15.6 9"/><path d="M4.2 16.5l15.6-9"/><path d="M9.6 4.6 12 7l2.4-2.4"/><path d="M9.6 19.4 12 17l2.4 2.4"/>',
        "Madeira": '<path d="M12 21V9"/><path d="M12 13c-3 0-5-2-5-5 3 0 5 2 5 5z"/><path d="M12 10c0-3 2-5 5-5 0 3-2 5-5 5z"/>'
    };
    // Elementos sem desenho próprio usam um círculo na cor deles.
    const fallback = '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/>';

    function icon(name, size) {
        if (!name || !colors[name]) return '';
        const body = paths[name] || fallback;
        const px = size || 16;
        return `<svg class="jr-icon" width="${px}" height="${px}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="color:${colors[name]}" aria-hidden="true">${body}</svg>`;
    }

    window.elementColors = colors;
    window.ShinobiIcons = { element: icon };
})();
