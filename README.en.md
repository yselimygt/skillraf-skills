[Türkçe](README.md) · **English** · [Deutsch](README.de.md)

<p align="center">
  <a href="https://yselimygt.github.io/skillraf/en/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="assets/skillraf.svg">
      <img src="assets/skillraf-light.svg" alt="SkillRaf" width="320">
    </picture>
  </a>
</p>

# Give your agent new skills

SkillRaf brings together 1,056 open-source agent skills. Browse descriptions and files, copy an installation command, or download a ZIP archive.

**Browse the catalog**

- [yselimygt.github.io/skillraf](https://yselimygt.github.io/skillraf/en/) · GitHub Pages
- [www.skillraf.com](https://www.skillraf.com/en/) · coming soon

[Sources and licenses](https://yselimygt.github.io/skillraf/en/sources/)

## Find skills with your agent

```sh
npx skills add yselimygt/skillraf-skills --skill skill-bul
```

Type `skillraf` and your agent will ask what you need. You can also type `skillraf presentations` or `Find a skill for presentations`. [skill-bul](skills/skill-bul/SKILL.md) searches the catalog locally and asks for confirmation before installation.

## Direct installation

For PowerPoint presentations, install [pptx](skills/pptx/SKILL.md) directly.

```sh
npx skills add yselimygt/skillraf-skills --skill pptx
```

Each package has its own license. Review the files, especially scripts, before installing.
