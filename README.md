# CSE 134B HW6 – Xinyi Hu Portfolio

Live site: https://YOUR-SITE.netlify.app/

## Build and preview

- Node version tested: 22.23.5
- Install: `npm install`
- Build: `npm run build`
- Preview: `npm start`, then open http://localhost:8080/
- Output folder: `_site/`

To host it somewhere else, run `npm run build` and upload the contents of `_site/`, or set the host's build command to `npm run build` and the publish folder to `_site`.

## Rebuild checks

**Part 1 – shared layout.** Every page uses `src/_includes/layouts/base.njk`, which includes `src/_includes/partials/header.njk` (nav, built from `src/_data/nav.json`) and `src/_includes/partials/footer.njk`. Edit the footer, rebuild, and the change shows on every page, for example:
- https://YOUR-SITE.netlify.app/
- https://YOUR-SITE.netlify.app/about/
- https://YOUR-SITE.netlify.app/resume/
- https://YOUR-SITE.netlify.app/contact/

**Part 2 – projects collection.** Each project is one Markdown file in `src/projects/`. The index is `src/projects.njk` and every detail page uses `src/_includes/layouts/project.njk`. I started with Immersive Touch and Triton2Go, then added `src/projects/cognitive-wheel.md` and rebuilt. It showed up on the index and got its own page:
- Index: https://YOUR-SITE.netlify.app/projects/
- New detail page: https://YOUR-SITE.netlify.app/projects/cognitive-wheel/

## Portfolio Walkthrough

### 1. Visitor task and design decisions

My site is mainly for recruiters looking at me for UX or engineering roles. A common thing they want to do is look at my projects and then check my actual code.

From the homepage (https://YOUR-SITE.netlify.app/), they can click Projects in the nav or "Check out more projects!" under Featured Projects. That takes them to https://YOUR-SITE.netlify.app/projects/, where they can read about each project and open one for more details. Below the projects is "Latest code on GitHub", which lists my recent repos. The "Hide course homework repositories" checkbox hides class assignments so my own projects show first.

I put the component on the Projects page because that's where someone is already looking at my work. After reading about a project, the next thing they'd probably want is to see the code, so it makes sense to have it right there instead of making them go search my GitHub.

The shared layout is in `src/_includes/layouts/base.njk`, with the header and footer in `src/_includes/partials/`. Each page has its own file in `src/` (like `index.njk` and `about.njk`), and each project is a Markdown file in `src/projects/`. The component is `src/js/github-repos.js`, and its styles are at the bottom of `src/css/styles.css`.

When I run the build, Eleventy turns all of these into plain HTML pages in `_site/` and copies over the CSS, JS and images. The repo list isn't part of the build. It loads in the browser: `github-repos.js` fetches my repos from the GitHub API and adds them to the page. When the visitor clicks the checkbox, it changes the component's `hide-coursework` attribute and the list updates without fetching again.

### 2. Testing and failure recovery

I tested this on https://YOUR-SITE.netlify.app/projects/.

When the request worked, the status said "Loading repositories…" for a moment and then "Showing 5 recently updated repositories." with the list below it. TODO: check this on the deployed site.

To test a failure, I set the Network tab in DevTools to Offline and ran `document.querySelector('github-repos').loadRepos()` in the console. The status changed to "Couldn't load repositories from GitHub. Check your connection and press Try again." and a Try again button showed up. The rest of the page still worked.

Then I set the network back to normal, tabbed to Try again and pressed Enter. The repos loaded again without reloading the page.

With JavaScript turned off, everything except the repo list still works, since the pages are plain HTML from the build. The nav, project text and images are all there. Inside the component there's a "See my repositories on GitHub" link instead, and the checkbox stays hidden because it wouldn't do anything.

The error handling is in `loadRepos()` in `src/js/github-repos.js`. It checks `response.ok` on line 42 and checks that the data is an array on line 47. If anything fails, the `catch` on line 53 shows the error message and shows the retry button. The fallback link and the hidden checkbox are written in `src/projects.njk`, and the script un-hides the checkbox on line 134.

### 3. Technical explanation – B. Fetch and error handling

`fetch()` only goes to `catch` if the request fails completely, like when you're offline. A 404 is still a response from the server, so `fetch()` treats it as a success. You have to check the status yourself.

My component does that in `src/js/github-repos.js`:

```js
const response = await fetch(REPOS_URL);
if (!response.ok) {
    throw new Error(`HTTP status ${response.status}`);
}
```

If the status isn't in the 200s, it throws an error, so it goes to `catch` too. The visitor then sees "Couldn't load repositories from GitHub. Check your connection and press Try again." and a Try again button.

### 4. Changed requirement – A. The API is frequently unavailable

I'd save the last list that loaded, so the section still shows something when GitHub is down.

In `src/js/github-repos.js`, after a successful fetch, I'd save the repos and the time to `localStorage`. If a later request fails, the component would show the saved list with a note like "Couldn't reach GitHub. This list is from Dec 11, 3:00 PM." and keep the Try again button. If nothing is saved yet, it shows the same error as now.

This helps visitors because they still see my repos, and the note tells them the list might be old. The tradeoff is that the saved list can be out of date, and the code has one more case to handle.

To test it, I'd load the page once while online, then go offline in DevTools and reload. The saved list and its time should show. Then I'd go back online, press Try again, and check that the list updates.

### 5. AI code review

I shared the `render()` method from `src/js/github-repos.js` (lines 60–100).

![AI review part 1](docs/ai-review-1.png)
![AI review part 2](docs/ai-review-2.png)

**What it recommended:** Move the filtering (hiding coursework and stopping at 6) into a separate `getVisibleRepos()` method, so `render()` only builds the HTML.

**Code that supports or contradicts it:** It's right that `textContent` keeps it safe (lines 79 and 85). But it also said my code already separates filtering from building the HTML, which isn't true. The limit check (line 66) and the coursework check (line 70) are inside the same loop that creates the elements. That's actually why its suggestion makes sense: adding another filter later would mean another `if` in that loop.

**Adopt, revise, or reject, and why:** Revise. I'd add the separate method, but write it with a simple loop like the rest of my code instead of `.filter().slice()`. Then the status can just use the list's length, and I can drop `count`.

**What I would test first:** That it still shows 6 repos, the checkbox still hides and shows the `cse134...` repos, the status number matches the list, and `handrail` (no language) still shows its date.
