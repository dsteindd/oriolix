// Runs before anything is painted, on the account pages as well as in the client, so that no page flashes in the wrong
// colors. The client stores the choice with MUI, which gives the key and the values.
(() => {
    const key = "mui-mode";
    const prefersDark = matchMedia("(prefers-color-scheme: dark)");

    const read = () => {
        try {
            const mode = localStorage.getItem(key);
            return mode === "light" || mode === "dark" ? mode : "system";
        } catch {
            return "system"; // Not allowed to store anything.
        }
    };
    const show = mode => {
        const isDark = mode === "dark" || (mode === "system" && prefersDark.matches);
        document.documentElement.setAttribute("data-bs-theme", isDark ? "dark" : "light");
    };
    show(read());

    // Only the account pages have this. The client has a menu.
    document.addEventListener("DOMContentLoaded", () => {
        const select = document.getElementById("color-mode");
        if (!select) return;

        const update = () => {
            select.value = read();
            show(select.value);
        };
        update();
        select.addEventListener("change", () => {
            show(select.value);
            try {
                localStorage.setItem(key, select.value);
            } catch {
                // It is only forgotten.
            }
        });
        prefersDark.addEventListener("change", update);
        window.addEventListener("storage", update);
        // Going back shows the page as it was left.
        window.addEventListener("pageshow", update);
    });
})();
