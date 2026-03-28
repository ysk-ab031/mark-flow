{ pkgs, lib, config, inputs, ... }:

{
  # Disable cachix to avoid trusted-users warning
  cachix.enable = false;

  # clasp is managed via package.json (@google/clasp v3)
  # Use `bunx @google/clasp` or `bun run clasp:*` commands

  languages.javascript = {
    enable = true;
    bun = {
      enable = true;
      install.enable = true;
    };
  };

  enterShell = ''
    echo "mark-flow development environment"
    echo "bun: $(bun --version)"
    echo "clasp: $(bunx @google/clasp --version)"
  '';

  scripts.build.exec = "bun run build";
  scripts.watch.exec = "bun run build:watch";
  scripts.push.exec = "bun run push";
  scripts.open.exec = "bun run clasp:open";
}
