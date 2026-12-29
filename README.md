# sadsol. ml

**Learn machine learning by building, experimenting, and solving real problems.**

[Explore the platform](https://ml.sadsol.ru) · [Curriculum](docs/CURRICULUM.md) · [Contributing](CONTRIBUTING.md)

sadsol. ml is a free, bilingual learning platform built by [sadsol.](https://sadsol.ru). It takes you from your first line of Python to machine learning, deep learning, and research through structured lessons, university lectures, interactive experiments, and hands-on projects.

## Explore. Learn. Build.

| 61 | 460 | 1384 | 61 | 45 |
| :---: | :---: | :---: | :---: | :---: |
| Courses | Lessons | Independent practice tasks | Projects | Career labs |

**Learn at your own pace.** Choose a specialization, assess your knowledge, set a weekly goal, and follow a personalized learning path.

## Learning paths

| Area | Topics |
| --- | --- |
| Foundations | Python, algorithms, SQL, mathematics from zero, linear algebra, calculus, probability, statistics |
| Classical ML | Regression, classification, ensembles, feature engineering, evaluation |
| Deep Learning | Neural networks, PyTorch, optimization, generative models |
| Computer Vision | Image processing, detection, segmentation, vision transformers |
| NLP & LLMs | Text processing, attention, transformers, fine-tuning, RAG, inference |
| Reinforcement Learning | MDPs, tabular methods, DQN, policy gradients |
| Applied ML | Audio, time series, recommendation systems |
| ML Engineering | MLOps, model serving, distributed training, MLSecOps, research |

Lessons combine original explanations, worked examples, curated lectures, and independent practice. Each theory lesson includes at least 600 words in both languages and five distinct practical tasks. Every course also has a dedicated hands-on practicum of at least two hours. The curriculum targets a 40/60 balance between theory and practice.

## Features

- **Interactive learning:** write and run Python directly in your browser, query SQLite, and explore data with interactive plots.
- **Personalized roadmaps:** choose your career goal, take a placement assessment, and build a weekly study plan.
- **Career labs:** work through three levels for each of 15 specializations, analyze supplied evidence, implement a Python experiment, and submit a structured report.
- **Projects:** complete practical assignments with defined inputs, deliverables, acceptance criteria, and downloadable Jupyter notebooks.
- **Progress tracking:** explore your skill profile, activity calendar, learning goals, and spaced repetition.
- **Flexible workflow:** learn in English or Russian, start as a guest, and optionally create an account to synchronize progress.
- **Local-first computing:** execute lightweight experiments on your device; use local Python or Colab for heavier workloads.

## Tech stack

React · TypeScript · React Router · Vite · Pyodide · SQLite · Node.js · Nginx

The platform serves prerendered pages through Nginx. Python execution happens on the learner's device. A separate lightweight API handles accounts and progress synchronization.

## Run locally

Requires Node.js 22.13+ and Python 3.

```bash
npm ci
npm run dev
```

Validate curriculum content and application types:

```bash
npm run content:check
npm run check
```

Create a production build:

```bash
npm run build:static
```

See the [deployment guide](docs/deploy-static/README.md) for Nginx and account synchronization.

## Contributing

Courses use versioned bilingual JSON manifests. Contributions are welcome: improve explanations, add exercises, fix translations, or extend learning paths.

Read the [contribution guide](CONTRIBUTING.md) and [content format](docs/CONTENT.md) before submitting a contribution.

## About sadsol.

An independent technology studio building software, web applications, machine learning systems, and digital tools.

**[sadsol.ru](https://sadsol.ru) · [ml.sadsol.ru](https://ml.sadsol.ru)**

## Licensing

- **Source code:** [MIT License](LICENSE).
- **Original educational content:** [CC BY-SA 4.0](LICENSE-CONTENT.md).
- **Third-party resources:** retain their respective licenses and attribution requirements.
