export interface SocialLink {
  label: string;
  handle: string;
  href: string;
  platform: "github" | "linkedin" | "scholar" | "discord" | "email";
}

export const profile = {
  name: "minsi hu",
  monogram: "mh",
  roleLine: "Software Engineer @ Capital One · UMD M.S./B.S. CS, B.S. Math",
  location: "Maryland / DC Area",
  heroHeadline: "hey!~ welcome to my personal site :D",
  heroBio: [
    "Hi, I'm Minsi! I recently graduated from the University of Maryland studying Mathematics and Computer Science, and I'm currently working as a software engineer at Capital One.",
    "Outside of work, I love making music, keeping my body in shape, playing video games with friends, watching wayyy too much anime, and getting lost in whatever interests me next!",
  ],
  contactNote:
    "Feel free to reach out to me via email, LinkedIn, or Discord!",
  discord: {
    handle: "mimsqueeze",
    url: "https://discordapp.com/users/731839286386884631",
  },
  email: "minsihu.dev@gmail.com",
  resumePath: "/Minsi_Hu_Resume.pdf",
  gtmId: "GTM-KBV5W925",
  seo: {
    siteTitle: "minsi hu",
    defaultDescription:
      "Personal website of minsi hu — software engineer, UMD CS & Math graduate, violinist, builder, and side-quest enthusiast.",
  },
  socials: [
    {
      label: "GitHub",
      handle: "Mimsqueeze",
      href: "https://github.com/Mimsqueeze",
      platform: "github",
    },
    {
      label: "LinkedIn",
      handle: "minsi-hu",
      href: "https://www.linkedin.com/in/minsi-hu/",
      platform: "linkedin",
    },
    {
      label: "Google Scholar",
      handle: "Minsi Hu",
      href: "https://scholar.google.com/citations?user=oTD6NQcAAAAJ&hl=en",
      platform: "scholar",
    },
    {
      label: "Discord",
      handle: "mimsqueeze",
      href: "https://discordapp.com/users/731839286386884631",
      platform: "discord",
    },
    {
      label: "Email",
      handle: "minsihu.dev@gmail.com",
      href: "mailto:minsihu.dev@gmail.com",
      platform: "email",
    },
  ] satisfies SocialLink[],
};
