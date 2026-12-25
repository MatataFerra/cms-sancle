import Link from "next/link";

import { routes } from "@/lib/routes";
import { LEGAL } from "@/lib/legal";

import { LegalDocument, type LegalSection } from "./legal-document";
import { Callout, DoDont, FactGrid, Ol, P, Term, Ul } from "./legal-prose";

const mail = <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>;
const terms = <Link href={routes.terms()}>Términos y condiciones</Link>;

const SUMMARY = [
  <>
    Guardamos lo mínimo para que la app funcione: tu cuenta y lo que vos cargás de tus propiedades.
  </>,
  <>
    <strong className="text-ink">Nunca vendemos datos</strong>, no hay publicidad, no hay
    rastreadores de terceros y nada se usa para entrenar inteligencia artificial.
  </>,
  <>
    Los servidores están en São Paulo, Brasil. Los documentos se guardan en privado y se abren con
    enlaces que vencen en minutos.
  </>,
  <>
    Podés pedir ver, corregir o borrar tus datos cuando quieras, gratis, escribiendo a {LEGAL.email}
    .
  </>,
];

const SECTIONS: LegalSection[] = [
  {
    id: "responsable",
    title: "Quién es responsable de tus datos",
    body: (
      <>
        <P>
          El responsable de la base de datos de usuarios de Sancle es {LEGAL.holder}, con domicilio
          en {LEGAL.location}, República Argentina (<Term>el Titular</Term>). Podés contactarlo en{" "}
          {mail}.
        </P>
        <P>Hay dos situaciones distintas, y conviene separarlas:</P>
        <Ul>
          <li>
            <Term>Tus datos de usuario</Term> (tu nombre, tu email, tu forma de ingresar): el
            Titular es el responsable y esta Política explica cómo los trata.
          </li>
          <li>
            <Term>Los datos que cargás de otras personas</Term>, como tus huéspedes: el responsable
            sos vos, y el Titular actúa como encargado del tratamiento por cuenta tuya, conforme al
            artículo 25 de la Ley 25.326 y a los {terms}.
          </li>
        </Ul>
        <P>
          Esta Política se dicta en cumplimiento de la Ley 25.326 de Protección de los Datos
          Personales, su Decreto Reglamentario 1558/2001 y las disposiciones de la Agencia de Acceso
          a la Información Pública (AAIP).
        </P>
      </>
    ),
  },
  {
    id: "datos",
    title: "Qué datos tratamos",
    body: (
      <>
        <FactGrid
          items={[
            {
              name: "Tu cuenta",
              detail:
                "Nombre, email y contraseña. La contraseña se guarda cifrada con un algoritmo de un solo sentido: nadie, ni nosotros, puede leerla. Si ingresás con Google, recibimos tu nombre, email y foto de perfil.",
            },
            {
              name: "Sesiones y seguridad",
              detail:
                "Fecha de ingreso, dirección IP y tipo de navegador de cada sesión abierta, para mantenerte conectado y detectar accesos sospechosos.",
            },
            {
              name: "Tus propiedades",
              detail:
                "Propiedades, reservas, fechas, precios, señas, cobros, gastos, roturas y notas que cargás vos o tu equipo.",
            },
            {
              name: "Tus huéspedes",
              detail:
                "Nombre, teléfono, email, ciudad e historial de estadías, y los documentos que subas: DNI, contratos, comprobantes de seña u otros.",
            },
            {
              name: "Invitaciones",
              detail:
                "El email de la persona a la que invitás y el rol que le das, hasta que acepta o la invitación vence.",
            },
            {
              name: "En tu navegador",
              detail:
                "La preferencia de tema (claro u oscuro), guardada solo en tu dispositivo. No se envía a nuestros servidores.",
            },
          ]}
        />
        <P>
          No pedimos datos sensibles y te pedimos que no los cargues. No recopilamos datos de tu
          ubicación, tus contactos del teléfono ni tu actividad en otros sitios.
        </P>
      </>
    ),
  },
  {
    id: "finalidad",
    title: "Para qué los usamos",
    body: (
      <>
        <P>Usamos los datos exclusivamente para:</P>
        <Ol>
          <li>crear tu cuenta, verificar tu email y permitirte ingresar;</li>
          <li>
            mostrarte tus propiedades, hacer los cálculos del Servicio y compartir la información
            con los miembros que vos habilitaste;
          </li>
          <li>
            enviarte los emails necesarios: confirmación de cuenta, cambio de contraseña e
            invitaciones. No te enviamos publicidad;
          </li>
          <li>proteger el Servicio, prevenir fraudes y accesos indebidos, y corregir errores;</li>
          <li>cumplir obligaciones legales o requerimientos de autoridades competentes.</li>
        </Ol>
        <P>
          La base legal es la relación contractual que tenemos con vos al aceptar los {terms} y tu
          consentimiento, que prestás al aceptar esta Política (artículo 5 de la Ley 25.326). Podés
          revocarlo en cualquier momento, aunque sin él no podemos prestarte el Servicio.
        </P>
      </>
    ),
  },
  {
    id: "uso-justo",
    title: "Uso justo: lo que nunca hacemos",
    body: (
      <>
        <P>
          Los datos que nos confiás sirven para una sola cosa: que puedas administrar tus
          alquileres. Ese es nuestro compromiso de uso justo.
        </P>
        <DoDont
          does={[
            "Tratar solo los datos necesarios para que la app funcione.",
            "Mostrar cada propiedad solo a sus miembros, verificando el permiso en cada pedido.",
            "Avisarte si un incidente de seguridad afecta tus datos.",
          ]}
          never={[
            "Vender, alquilar o compartir datos con fines comerciales.",
            "Mostrar publicidad o usar rastreadores, píxeles o analíticas de terceros.",
            "Entrenar modelos de inteligencia artificial con tus datos o los de tus huéspedes.",
            "Contactar a tus huéspedes o usar sus datos para cualquier fin propio.",
          ]}
        />
      </>
    ),
  },
  {
    id: "quien-ve",
    title: "Quién puede ver tu información",
    body: (
      <>
        <Ul>
          <li>
            <Term>Los miembros de cada propiedad</Term> ven sus reservas, gastos y documentos. Los
            contactos de huéspedes forman una agenda que comparten todas las propiedades de un mismo
            propietario, así un huésped que vuelve se reconoce en cualquiera de ellas; por eso los
            administradores ven esa agenda completa, pero solo el historial de las propiedades en
            las que participan.
          </li>
          <li>
            <Term>Nuestros proveedores</Term>, que alojan y hacen funcionar el Servicio, solo en la
            medida necesaria y bajo obligaciones de confidencialidad y seguridad (ver la cláusula
            siguiente).
          </li>
          <li>
            <Term>Autoridades</Term>, solo ante una orden judicial o un requerimiento legal válido.
            Si la ley lo permite, te avisamos antes.
          </li>
        </Ul>
        <P>
          Ninguna otra persona accede a tus datos. Si en el futuro el Servicio cambiara de titular,
          te avisaríamos antes y esta Política seguiría aplicándose a los datos ya cargados.
        </P>
      </>
    ),
  },
  {
    id: "proveedores",
    title: "Proveedores y transferencia internacional",
    body: (
      <>
        <P>Para prestar el Servicio trabajamos con estos proveedores:</P>
        <FactGrid
          items={[
            {
              name: "Vercel",
              where: "São Paulo, Brasil",
              detail:
                "Aloja la aplicación, atiende cada pedido y detecta programas automáticos para frenar abusos.",
            },
            {
              name: "Neon",
              where: "São Paulo, Brasil",
              detail:
                "Base de datos donde se guarda tu cuenta y la información de tus propiedades.",
            },
            {
              name: "Cloudflare R2",
              where: "Red global",
              detail:
                "Guarda los documentos que subís, cifrados y en privado. Solo se abren con un enlace firmado que vence a los 5 minutos.",
            },
            {
              name: "Resend",
              where: "São Paulo, Brasil",
              detail: "Envía los emails de confirmación, contraseña e invitaciones.",
            },
            {
              name: "Google",
              where: "Estados Unidos",
              detail: "Solo si elegís ingresar con tu cuenta de Google.",
            },
          ]}
        />
        <P>
          Algunos de estos proveedores tienen sede o infraestructura fuera de la Argentina, en
          países que la AAIP todavía no reconoce con un nivel de protección adecuado. Por eso,
          conforme al artículo 12 de la Ley 25.326, al aceptar esta Política prestás tu
          consentimiento expreso para esas transferencias, que hacemos solo con proveedores que se
          obligan por contrato a proteger los datos con medidas de seguridad y confidencialidad
          equivalentes a las de la ley argentina.
        </P>
      </>
    ),
  },
  {
    id: "seguridad",
    title: "Cómo protegemos los datos",
    body: (
      <>
        <Ul>
          <li>Toda la comunicación viaja cifrada (HTTPS).</li>
          <li>Las contraseñas se guardan cifradas y nunca en texto legible.</li>
          <li>
            Cada pedido verifica quién sos y qué rol tenés en esa propiedad; nadie ve datos de una
            propiedad a la que no pertenece.
          </li>
          <li>
            Los documentos no tienen una dirección pública: cada vez que abrís uno se genera un
            enlace temporal, previa verificación de tu permiso.
          </li>
          <li>
            Verificamos los emails antes de habilitar una cuenta y limitamos los intentos de
            ingreso.
          </li>
        </Ul>
        <P>
          Ningún sistema es infalible. Si ocurriera un incidente que afecte tus datos, te vamos a
          avisar sin demora indebida, con lo que sepamos sobre lo ocurrido y las medidas tomadas, y
          lo vamos a comunicar a la autoridad cuando corresponda.
        </P>
      </>
    ),
  },
  {
    id: "conservacion",
    title: "Cuánto tiempo los guardamos",
    body: (
      <>
        <Ul>
          <li>
            Los datos de tu cuenta y de tus propiedades se guardan mientras tu cuenta esté activa.
          </li>
          <li>
            Lo que borrás en la app se elimina en el momento. Al borrar un documento o una reserva,
            también se borran los archivos guardados.
          </li>
          <li>Las invitaciones no aceptadas se descartan cuando vencen.</li>
          <li>
            Si pedís la baja, eliminamos tus datos dentro de los 30 días, salvo lo que debamos
            conservar por obligación legal. Las copias de seguridad se sobrescriben en sus ciclos
            normales.
          </li>
        </Ul>
      </>
    ),
  },
  {
    id: "derechos",
    title: "Tus derechos",
    body: (
      <>
        <P>Como titular de tus datos personales, tenés derecho a:</P>
        <Ol>
          <li>
            <Term>acceso</Term>: saber qué datos tuyos tenemos. Respondemos dentro de los 10 días
            corridos (artículo 14 de la Ley 25.326);
          </li>
          <li>
            <Term>rectificación, actualización y supresión</Term>: corregir datos inexactos o pedir
            que los borremos. Lo hacemos dentro de los 5 días hábiles (artículo 16);
          </li>
          <li>
            <Term>oposición y revocación</Term>: oponerte a un tratamiento o retirar tu
            consentimiento;
          </li>
          <li>
            <Term>copia</Term>: recibir tus datos en un formato de uso común.
          </li>
        </Ol>
        <P>
          Para ejercerlos, escribinos a {mail} desde el email de tu cuenta. Si nos escribís desde
          otra dirección, te vamos a pedir que acredites tu identidad. Es gratis.
        </P>
        <P>
          <Term>Si sos huésped</Term> y tus datos fueron cargados por un propietario, ese
          propietario es el responsable: dirigí tu pedido a quien te alquiló. Si nos escribís a
          nosotros, le vamos a hacer llegar el pedido y vamos a colaborar para que se responda.
        </P>
        <Callout title="Información obligatoria (Disposición AAIP 10/2008)">
          <p className="m-0">
            El titular de los datos personales tiene la facultad de ejercer el derecho de acceso a
            los mismos en forma gratuita a intervalos no inferiores a seis meses, salvo que se
            acredite un interés legítimo al efecto conforme lo establecido en el artículo 14, inciso
            3 de la Ley N° 25.326.
          </p>
          <p className="m-0">
            La Agencia de Acceso a la Información Pública, en su carácter de Órgano de Control de la
            Ley N° 25.326, tiene la atribución de atender las denuncias y reclamos que interpongan
            quienes resulten afectados en sus derechos por incumplimiento de las normas vigentes en
            materia de protección de datos personales.
          </p>
        </Callout>
      </>
    ),
  },
  {
    id: "cookies",
    title: "Cookies y almacenamiento local",
    body: (
      <>
        <P>Usamos solo lo indispensable para que el Servicio funcione:</P>
        <Ul>
          <li>
            una <Term>cookie de sesión</Term> que te mantiene conectado hasta 30 días, o hasta que
            cierres la sesión;
          </li>
          <li>
            el <Term>almacenamiento local</Term> de tu navegador, para recordar si preferís el tema
            claro u oscuro.
          </li>
        </Ul>
        <P>
          No usamos cookies de publicidad ni de analítica, ni herramientas de seguimiento de
          terceros. Si ingresás con Google, Google puede usar sus propias cookies en sus páginas,
          según su política de privacidad.
        </P>
        <P>
          Al crear una cuenta o pedir restablecer tu contraseña, Vercel comprueba de forma
          automática que el pedido venga de una persona y no de un programa, con datos técnicos de
          tu navegador. Esa comprobación no guarda cookies.
        </P>
      </>
    ),
  },
  {
    id: "menores",
    title: "Menores de edad",
    body: (
      <P>
        El Servicio no está dirigido a menores de 18 años y no pueden crear una cuenta. Si un
        huésped viaja con menores, alcanza con registrar la cantidad de personas: no cargues sus
        documentos salvo que sea imprescindible y cuentes con la autorización de quien ejerce la
        responsabilidad parental.
      </P>
    ),
  },
  {
    id: "cambios",
    title: "Cambios en esta Política",
    body: (
      <P>
        Si modificamos esta Política, publicamos la nueva versión en esta página con su fecha. Si el
        cambio es importante, por ejemplo un nuevo proveedor o una nueva finalidad, te avisamos por
        email o dentro de la app con al menos 15 días de anticipación. Nunca vamos a usar tus datos
        para una finalidad nueva e incompatible sin tu consentimiento.
      </P>
    ),
  },
  {
    id: "contacto",
    title: "Contacto",
    body: (
      <P>
        Para cualquier consulta sobre esta Política o sobre tus datos, escribinos a {mail}.
        Respondemos dentro de los plazos de la ley y, en general, mucho antes.
      </P>
    ),
  },
];

export function PrivacyPage() {
  return (
    <LegalDocument
      kind="privacy"
      title="Política de privacidad"
      intro={
        <p className="m-0">
          Qué datos guarda Sancle, para qué, dónde y por cuánto tiempo, y cómo podés pedir verlos,
          corregirlos o borrarlos. Sin letra chica.
        </p>
      }
      summary={SUMMARY}
      sections={SECTIONS}
    />
  );
}
