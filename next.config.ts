import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /**
   * La web anterior sirve /es/, /es/products/… con barra final, y esas URLs
   * están indexadas y enlazadas. Sin esto Next redirige a la versión sin barra
   * y se cambian todas las direcciones del sitio de golpe.
   */
  trailingSlash: true,

  // La sección de ibéricos y serrano se retiró; su URL lleva a la de jamones.
  redirects: async () => [{
    source: "/:lang/products/jamones-ibericos-serrano/",
    destination: "/:lang/products/jamones-ibericos-dop/",
    permanent: false,
  }],

  // Los correos del pedido, de la cuenta y del desistimiento llevan el logo dentro y lo leen del disco.
  outputFileTracingIncludes: {
    "/api/stripe": ["./public/marca/logo-correo.png"],
    "/*/account": ["./public/marca/logo-correo.png"],
    "/*/withdrawal": ["./public/marca/logo-correo.png"],
  },

  images: {
    // Sin tocar imageSizes/deviceSizes: recortarlos hace que Next pida anchos
    // que ya no existen y el optimizador responde 400 (imágenes rotas).
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
