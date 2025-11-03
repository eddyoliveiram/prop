import { Linkedin } from "lucide-react";

export const Footer = () => {
  return (
    <footer className="w-full border-t bg-card/50 backdrop-blur-sm mt-auto">
      <div className="container mx-auto px-4 py-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="hidden md:block flex-1"></div>

          <div className="text-center">
            <p className="text-sm text-muted-foreground">
              © 2025
            </p>
          </div>

          <div className="flex-1 flex justify-end">
            <a
              href="https://www.linkedin.com/in/mesquita-software-engineer/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary/10 hover:bg-primary/20 transition-colors duration-200 group flex-shrink-0"
            >
              <Linkedin className="h-5 w-5 text-primary group-hover:scale-110 transition-transform" />
              <span className="text-sm font-medium">
                Desenvolvido por Eddy Mesquita
              </span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
