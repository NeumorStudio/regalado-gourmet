import type { InfoProducto } from "@/lib/etiqueta";

/** La información de la etiqueta, para la ficha de compra y la tarjeta. */
export function DatosProducto({ info }: { info: InfoProducto }) {
  return (
    <div className="text-left font-sans text-xs leading-relaxed text-tinta-2">
      <dl className="space-y-2">
        {info.filas.map(([nombre, valor]) => (
          <div key={nombre}>
            <dt className="font-semibold text-tinta">{nombre}</dt>
            <dd>{valor}</dd>
          </div>
        ))}
      </dl>
      {info.nutricion && (
        <table className="mt-3 w-full border-collapse tabular-nums">
          <caption className="pb-1 text-left font-semibold text-tinta">{info.nutricion.titulo}</caption>
          <tbody>
            {info.nutricion.filas.map(([nombre, valor]) => (
              <tr key={nombre} className="border-t border-linea">
                <th scope="row" className="py-1 text-left font-normal">{nombre}</th>
                <td className="py-1 text-right">{valor}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
