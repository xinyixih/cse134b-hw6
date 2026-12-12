const API_URL = "https://api.oq-134b.site/validate-inputs";

const form = document.querySelector("#explorer-form");
const select = document.querySelector("#topic");
const status = document.querySelector("#explorer-status");
const retryButton = document.querySelector("#explorer-retry");
const resultsView = document.querySelector("#results-view");
const resultsHeading = document.querySelector("#results-heading");
const resultsList = document.querySelector("#results-list");
const detailView = document.querySelector("#detail-view");

let projects = [];
let lastTopic = "All";

form.hidden = false;

// Send the chosen topic to the course endpoint, then show matching projects
async function searchTopic(topic) {
    lastTopic = topic;
    retryButton.hidden = true;
    status.textContent = "Loading…";

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ inputs: { topic: topic } })
        });

        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.error || `HTTP status ${response.status}`);
        }

        const checkedTopic = data.inputs.topic;   // use the value the endpoint sent back
        // only add a history entry if the URL doesn't already show this topic
        const params = new URLSearchParams(location.search);
        if (params.get("topic") !== checkedTopic || params.get("project")) {
            history.pushState({}, "", `?topic=${encodeURIComponent(checkedTopic)}`);
        }
        showResults(checkedTopic);
    } catch (error) {
        console.error("Search failed.", error);
        status.textContent = "Couldn't load results. Check your connection and press Try again.";
        retryButton.hidden = false;
    }
}

function showResults(topic) {
    select.value = topic;
    detailView.hidden = true;
    resultsView.hidden = false;
    resultsList.innerHTML = "";

    let count = 0;
    for (const project of projects) {
        if (topic !== "All" && !project.topics.includes(topic)) {
            continue;
        }
        const item = document.createElement("li");
        const link = document.createElement("a");
        link.href = `?topic=${encodeURIComponent(topic)}&project=${project.slug}`;
        link.textContent = project.title;
        link.addEventListener("click", (event) => {
            event.preventDefault();
            history.pushState({}, "", link.href);
            showDetail(project.slug);
        });
        item.appendChild(link);

        const summary = document.createElement("p");
        summary.textContent = project.summary;
        item.appendChild(summary);

        resultsList.appendChild(item);
        count++;
    }

    resultsHeading.textContent = topic === "All" ? "All projects" : `Projects about ${topic}`;
    if (count === 0) {
        status.textContent = `No projects match "${topic}" yet. Try another topic.`;
    } else {
        status.textContent = `Found ${count} project${count === 1 ? "" : "s"}.`;
    }
}

function showDetail(slug) {
    const project = projects.find((p) => p.slug === slug);
    if (!project) {
        status.textContent = "That project wasn't found.";
        return;
    }

    resultsView.hidden = true;
    detailView.hidden = false;
    status.textContent = "";

    document.querySelector("#detail-heading").textContent = project.title;
    document.querySelector("#detail-summary").textContent = project.summary;
    document.querySelector("#detail-topics").textContent = "Topics: " + project.topics.join(", ");
    document.querySelector("#detail-link").href = project.url;

    const params = new URLSearchParams(location.search);
    const topic = params.get("topic") || "All";
    select.value = topic;
    document.querySelector("#detail-back").href = `?topic=${encodeURIComponent(topic)}`;
}

// Show whatever view the current URL asks for (used on load and on Back/Forward)
function showFromURL() {
    const params = new URLSearchParams(location.search);
    const topic = params.get("topic");
    const slug = params.get("project");

    if (slug) {
        showDetail(slug);
    } else if (topic) {
        searchTopic(topic);
    } else {
        resultsView.hidden = true;
        detailView.hidden = true;
        status.textContent = "";
        select.value = "All";
    }
}

form.addEventListener("submit", (event) => {
    event.preventDefault();
    searchTopic(select.value);
});

retryButton.addEventListener("click", () => searchTopic(lastTopic));

document.querySelector("#detail-back").addEventListener("click", (event) => {
    event.preventDefault();
    history.pushState({}, "", event.currentTarget.href);
    showFromURL();
});

window.addEventListener("popstate", showFromURL);

// Load the project list (built by Eleventy from src/projects/), then show the view in the URL
fetch("/projects.json")
    .then((response) => response.json())
    .then((data) => {
        projects = data;
        showFromURL();
    })
    .catch((error) => {
        console.error("Could not load projects.", error);
        status.textContent = "Couldn't load the project list. Please reload the page.";
    });
