const REPOS_URL = "https://api.github.com/users/xinyixih/repos?sort=pushed&per_page=30";

class GithubRepos extends HTMLElement {
    static observedAttributes = ["hide-coursework"];

    connectedCallback() {
        this.repos = [];
        this.innerHTML = "";   // remove the no-JS fallback link

        this.status = document.createElement("p");
        this.status.setAttribute("role", "status");
        
        this.appendChild(this.status);

        this.list = document.createElement("ul");
        this.list.className = "repo-list";
        this.appendChild(this.list);

        this.retryButton = document.createElement("button");
        this.retryButton.type = "button";
        this.retryButton.textContent = "Try again";
        this.retryButton.hidden = true;
        this.retryButton.addEventListener("click", () => this.loadRepos());
        this.appendChild(this.retryButton);

        const allLink = document.createElement("a");
        allLink.href = "https://github.com/xinyixih?tab=repositories";
        allLink.textContent = "See all my repositories on GitHub";
        const linkLine = document.createElement("p");
        linkLine.appendChild(allLink);
        this.appendChild(linkLine);

        this.loadRepos();
    }

    async loadRepos() {
        this.retryButton.hidden = true;
        this.status.textContent = "Loading repositories…";

        try {
            const response = await fetch(REPOS_URL);
            if (!response.ok) {
                throw new Error(`HTTP status ${response.status}`);
            }

            const data = await response.json();
            if (!Array.isArray(data)) {
                throw new Error("Expected a list of repos.");
            }

            this.repos = data.filter((repo) => !repo.fork);   // only my own repos
            this.render();
        } catch (error) {
            console.error("Could not load repos.", error);
            this.status.textContent = "Couldn't load repositories from GitHub. Check your connection and press Try again.";
            this.retryButton.hidden = false;
        }
    }

    render() {
        const hideCoursework = this.hasAttribute("hide-coursework");
        this.list.innerHTML = "";
        let count = 0;

        for (const repo of this.repos) {
            if (count === 6) {
                break;
            }
            // course homework repos are named like "cse134b-hw5"
            if (hideCoursework && repo.name.startsWith("cse")) {
                continue;
            }

            const item = document.createElement("li");

            const name = document.createElement("h3");
            const link = document.createElement("a");
            link.href = repo.html_url;
            link.textContent = repo.name;          // textContent = safe, no HTML runs
            name.appendChild(link);
            item.appendChild(name);

            if (repo.description) {
                const description = document.createElement("p");
                description.textContent = repo.description;
                item.appendChild(description);
            }

            const date = new Date(repo.pushed_at).toLocaleDateString();
            const meta = document.createElement("p");
            meta.className = "repo-meta";
            meta.textContent = repo.language ? `${repo.language} · Updated ${date}` : `Updated ${date}`;
            item.appendChild(meta);

            this.list.appendChild(item);
            count++;
        }

        this.status.textContent = `Showing ${count} recently updated repositories.`;
    }

    attributeChangedCallback() {
        if (this.repos && this.repos.length > 0) {   // only after the repos have loaded
            this.render();
        }
    }
}
customElements.define("github-repos", GithubRepos);

// Checkbox on the page: hide or show coursework repos, saved in localStorage
const COURSEWORK_KEY = "hide-coursework";
const checkbox = document.querySelector("#coursework-toggle");
const panel = document.querySelector("github-repos");

function readHideCoursework() {
    try {
        return localStorage.getItem(COURSEWORK_KEY) !== "false";   // default: hide
    } catch (error) {
        console.warn("Could not read the saved filter.", error);
        return true;
    }
}

function saveHideCoursework(hide) {
    try {
        localStorage.setItem(COURSEWORK_KEY, hide);
    } catch (error) {
        console.warn("Could not save the filter.", error);
    }
}

checkbox.checked = readHideCoursework();
panel.toggleAttribute("hide-coursework", checkbox.checked);
document.querySelector("#repo-controls").hidden = false;

checkbox.addEventListener("change", () => {
    panel.toggleAttribute("hide-coursework", checkbox.checked);
    saveHideCoursework(checkbox.checked);
});
