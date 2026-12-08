import Link from "next/link";

import { routes } from "@/lib/routes";
import { LEGAL } from "@/lib/legal";

import { LegalDocument, type LegalSection } from "./legal-document";
import { Callout, DoDont, Ol, P, Term, Ul } from "./legal-prose";

const mail = <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>;
const privacy = <Link href={routes.privacy()}>Política de privacidad</Link>;

const SUMMARY = [
  <>
    Sancle es una herramienta para organizar tus alquileres de temporada. No alquila, no cobra ni
    intermedia entre vos y tus huéspedes.
  </>,
  <>
    <strong className="text-ink">Lo que cargás es tuyo.</strong> Lo usamos solo para que la app
    funcione: no lo vendemos, no hacemos publicidad con él y no entrenamos inteligencia artificial.
  </>,
  <>
    Los datos de tus huéspedes los cargás vos: necesitás tener motivo y permiso para hacerlo, y
    pedir solo lo necesario.
  </>,
  <>
    Te podés ir cuando quieras y llevarte una copia. Si cambiamos algo importante, te avisamos
    antes.
  </>,
];

const SECTIONS: LegalSection[] = [
  {
    id: "partes",
    title: "Quiénes somos y qué aceptás",
    body: (
      <>
        <P>
          Sancle (en adelante, <Term>el Servicio</Term>) es una aplicación web disponible en
          administratupropiedad.com.ar, desarrollada y operada por {LEGAL.holder}, con domicilio en{" "}
          {LEGAL.location}, República Argentina (en adelante, <Term>el Titular</Term>,{" "}
          <Term>nosotros</Term>).
        </P>
        <P>
          Estos Términos y condiciones (<Term>los Términos</Term>) regulan el uso del Servicio por
          parte de toda persona que crea una cuenta o ingresa a ella (<Term>vos</Term>,{" "}
          <Term>el Usuario</Term>). Junto con la {privacy}, que forma parte de ellos, constituyen el
          acuerdo completo entre vos y el Titular.
        </P>
        <P>
          Al crear una cuenta, aceptar una invitación o usar el Servicio declarás que leíste,
          entendiste y aceptás estos Términos. Se trata de un contrato celebrado por medios
          electrónicos y con cláusulas predispuestas, en los términos de los artículos 984 a 989 y
          1105 a 1108 del Código Civil y Comercial de la Nación. Si no estás de acuerdo con ellos,
          no uses el Servicio.
        </P>
      </>
    ),
  },
  {
    id: "servicio",
    title: "Qué es Sancle y qué no es",
    body: (
      <>
        <P>
          El Servicio es una herramienta de gestión que permite registrar reservas en un calendario,
          llevar cobros, gastos y roturas, calcular el resultado de cada mes, agendar contactos de
          huéspedes, guardar documentación de cada estadía y compartir el acceso a una propiedad con
          otras personas.
        </P>
        <P>Para que no haya malentendidos, el Servicio no es:</P>
        <Ul>
          <li>
            una inmobiliaria, un corredor ni una plataforma de reservas: no publica tus propiedades,
            no consigue huéspedes y no es parte de los contratos de locación que celebres;
          </li>
          <li>
            un medio de pago: no recibe, retiene ni transfiere dinero, y los cobros que registrás
            son una anotación tuya;
          </li>
          <li>
            un servicio de asesoramiento contable, impositivo ni legal. Los totales, saldos y netos
            se calculan con los datos que cargás y sirven como referencia de gestión; no reemplazan
            tus registros obligatorios ni el consejo de un profesional.
          </li>
        </Ul>
      </>
    ),
  },
  {
    id: "cuenta",
    title: "Tu cuenta",
    body: (
      <>
        <P>
          El acceso al Servicio es, por ahora, por habilitación o invitación. Para usarlo tenés que
          ser mayor de 18 años y tener capacidad para contratar.
        </P>
        <P>Al crear y usar tu cuenta te comprometés a:</P>
        <Ol>
          <li>dar datos verdaderos y mantenerlos actualizados;</li>
          <li>
            usar una contraseña segura y no compartirla. La cuenta es personal: si otra persona
            necesita acceso, invitala con su propio email;
          </li>
          <li>
            avisarnos enseguida a {mail} si sospechás que alguien entró a tu cuenta sin permiso.
          </li>
        </Ol>
        <P>
          Sos responsable de lo que se haga desde tu cuenta mientras no nos hayas avisado de un uso
          indebido. Si ingresás con Google, también se aplican las condiciones de Google para esa
          cuenta.
        </P>
      </>
    ),
  },
  {
    id: "equipo",
    title: "Propiedades, roles y equipo",
    body: (
      <>
        <P>
          Cada propiedad tiene sus miembros, con rol de <Term>propietario</Term> o de{" "}
          <Term>administrador</Term>. El propietario decide a quién invita, qué rol le da y cuándo
          le quita el acceso. Las personas a las que invitás ven y pueden modificar la información
          de esa propiedad según su rol, y los administradores ven además la agenda de contactos que
          comparten tus propiedades.
        </P>
        <P>
          Lo que hace un administrador dentro de una propiedad se considera hecho con autorización
          de su propietario. Si alguien deja de colaborar con vos, quitale el acceso: el Titular no
          interviene en las relaciones entre los miembros de una propiedad.
        </P>
      </>
    ),
  },
  {
    id: "uso-justo",
    title: "Tus datos y el uso justo que hacemos de ellos",
    body: (
      <>
        <P>
          Todo lo que cargás en el Servicio (reservas, montos, gastos, notas, contactos y
          documentos, en adelante <Term>tu Contenido</Term>) es y sigue siendo tuyo. No adquirimos
          ningún derecho de propiedad sobre él.
        </P>
        <P>
          Para poder prestarte el Servicio nos otorgás una autorización limitada, no exclusiva,
          gratuita y revocable para alojar, copiar con fines de respaldo, procesar y mostrar tu
          Contenido a vos y a los miembros que vos habilitaste. Esa autorización tiene una única
          finalidad, que el Servicio funcione, y termina cuando se elimina tu Contenido o tu cuenta.
        </P>
        <DoDont
          does={[
            "Guardar tu Contenido y mostrarlo a quienes vos invitaste.",
            "Hacer los cálculos que ves en pantalla y enviarte los emails que la app necesita (confirmación, contraseña, invitaciones).",
            "Mantener copias de seguridad y registros técnicos para que nada se pierda y el Servicio sea seguro.",
          ]}
          never={[
            "Vender, alquilar o ceder tu Contenido o los datos de tus huéspedes.",
            "Usarlo para publicidad, para armar perfiles o para contactar a tus huéspedes.",
            "Usarlo para entrenar modelos de inteligencia artificial, propios o de terceros.",
            "Mirar tu Contenido, salvo que lo pidas para darte soporte, sea indispensable para resolver un problema de seguridad o lo ordene una autoridad competente.",
          ]}
        />
        <P>
          Podemos usar información técnica que no identifica a nadie (por ejemplo, cantidad de
          errores o tiempos de respuesta) para mantener y mejorar el Servicio. El detalle de qué
          datos tratamos, con qué proveedores y por cuánto tiempo está en la {privacy}.
        </P>
      </>
    ),
  },
  {
    id: "huespedes",
    title: "Datos de tus huéspedes y de otras personas",
    body: (
      <>
        <P>
          Cuando cargás datos de huéspedes u otras personas (nombre, teléfono, email, ciudad, DNI,
          contratos o comprobantes), vos sos el <Term>responsable</Term> de esos datos en los
          términos de la Ley 25.326 de Protección de los Datos Personales, y el Titular actúa como{" "}
          <Term>encargado del tratamiento</Term> por cuenta tuya (artículo 25 de esa ley): los trata
          solo para prestarte el Servicio, siguiendo tus indicaciones, y no los usa para nada más.
        </P>
        <Callout tone="warning" title="Lo que te toca como responsable">
          <Ol>
            <li>
              tener una base legal para tratar esos datos, por ejemplo que sean necesarios para el
              contrato de alquiler, o contar con el consentimiento del huésped;
            </li>
            <li>
              informarle a tu huésped que guardás sus datos y documentos, para qué y dónde puede
              pedir acceso, corrección o borrado;
            </li>
            <li>
              pedir y cargar solo lo necesario. No subas datos sensibles (salud, religión, opiniones
              políticas u otros del artículo 2 de la Ley 25.326) ni documentos de menores de edad
              que no sean imprescindibles;
            </li>
            <li>
              borrar lo que ya no necesites y responder los pedidos de tus huéspedes. Si un huésped
              nos escribe a nosotros, le vamos a indicar que se comunique con vos y te vamos a
              ayudar a cumplir.
            </li>
          </Ol>
        </Callout>
        <P>
          Si incumplís estas obligaciones y eso genera un reclamo contra el Titular, te vas a hacer
          cargo de los daños y gastos razonables que ocasione, en la medida en que la ley lo
          permita.
        </P>
      </>
    ),
  },
  {
    id: "uso-aceptable",
    title: "Uso aceptable del Servicio",
    body: (
      <>
        <P>
          El Servicio está pensado para administrar alquileres de temporada. Te comprometés a no
          usarlo para:
        </P>
        <Ul>
          <li>
            cargar contenido ilegal, falso, ofensivo o que infrinja derechos de terceros, incluidos
            documentos de personas que no te autorizaron;
          </li>
          <li>
            subir archivos con virus o código malicioso, o archivos que no correspondan a la gestión
            de tus propiedades;
          </li>
          <li>
            intentar acceder a cuentas, propiedades o datos ajenos, eludir los controles de acceso o
            probar la seguridad del Servicio sin nuestra autorización escrita;
          </li>
          <li>
            extraer datos de forma automatizada, copiar, descompilar o hacer ingeniería inversa del
            Servicio, o revenderlo o sublicenciarlo;
          </li>
          <li>sobrecargar la infraestructura con un uso que exceda lo razonable.</li>
        </Ul>
        <P>
          Para que el Servicio sea sostenible para todos hay límites técnicos razonables: por
          ejemplo, los documentos se aceptan en PDF, JPG o PNG de hasta 10 MB cada uno, y hay
          límites a la cantidad de pedidos por minuto. Podemos ajustarlos, y si un cambio afecta
          cómo usás el Servicio te avisamos antes.
        </P>
      </>
    ),
  },
  {
    id: "disponibilidad",
    title: "Disponibilidad, cambios y copias",
    body: (
      <>
        <P>
          Ponemos nuestro mejor esfuerzo para que el Servicio esté disponible y funcione bien, pero
          no podemos garantizar que no tenga interrupciones o errores. Puede haber pausas por
          mantenimiento, por fallas de proveedores o por causas ajenas a nuestro control.
        </P>
        <P>
          El Servicio puede cambiar: podemos agregar, modificar o quitar funciones. Si quitamos algo
          que uses de forma habitual, te avisamos con anticipación razonable.
        </P>
        <P>
          Hacemos copias de seguridad, pero el Servicio no reemplaza tu archivo: guardá los
          originales de contratos y comprobantes que tengas obligación legal de conservar.
        </P>
      </>
    ),
  },
  {
    id: "precio",
    title: "Precio",
    body: (
      <P>
        Hoy el Servicio no tiene costo. Si en el futuro decidimos cobrarlo, te vamos a avisar con al
        menos 30 días de anticipación, con el precio y las condiciones, y no se te va a cobrar nada
        sin que lo aceptes de forma expresa. Si no aceptás, vas a poder llevarte tu Contenido y dar
        de baja la cuenta.
      </P>
    ),
  },
  {
    id: "propiedad-intelectual",
    title: "Propiedad intelectual",
    body: (
      <P>
        El software, el diseño, la marca Sancle, el logo y los textos del Servicio pertenecen al
        Titular y están protegidos por la Ley 11.723 de Propiedad Intelectual y demás normas
        aplicables. Te damos permiso para usarlos solo mientras uses el Servicio y conforme a estos
        Términos. Que parte del código fuente pueda verse públicamente no implica una licencia para
        copiarlo, modificarlo ni usarlo con otros fines.
      </P>
    ),
  },
  {
    id: "responsabilidad",
    title: "Responsabilidad",
    body: (
      <>
        <P>
          Respondemos por los daños que te cause un incumplimiento nuestro en los términos de la
          ley. En la medida en que la ley lo permita, el Titular no responde por:
        </P>
        <Ul>
          <li>
            decisiones que tomes en base a los datos que cargaste, ni por errores en esos datos;
          </li>
          <li>conflictos entre vos y tus huéspedes, ni entre los miembros de una propiedad;</li>
          <li>
            el uso de tu cuenta por terceros a quienes les diste tus credenciales o el acceso;
          </li>
          <li>
            interrupciones o pérdidas causadas por caso fortuito, fuerza mayor o fallas de redes y
            servicios de terceros que no controlamos.
          </li>
        </Ul>
        <P>
          Nada de lo anterior limita la responsabilidad por dolo o culpa grave, ni los derechos que
          te correspondan como consumidor según la Ley 24.240 de Defensa del Consumidor: si alguna
          de estas cláusulas fuera contraria a esa ley, se tendrá por no escrita y el resto seguirá
          vigente.
        </P>
      </>
    ),
  },
  {
    id: "baja",
    title: "Baja de la cuenta y suspensión",
    body: (
      <>
        <P>
          Podés dejar de usar el Servicio cuando quieras. Para dar de baja la cuenta y pedir una
          copia de tu Contenido, escribinos a {mail} desde el email de tu cuenta. Te enviamos la
          copia en un formato de uso común y, una vez confirmada la baja, eliminamos tu Contenido
          dentro de los 30 días, salvo lo que la ley nos obligue a conservar. Las copias de
          seguridad se van sobrescribiendo en sus ciclos normales.
        </P>
        <P>
          Si sos el único propietario de una propiedad con otros miembros, antes de la baja vas a
          tener que pasarle la propiedad a otro propietario o confirmar que se borre junto con sus
          datos.
        </P>
        <P>
          Podemos suspender o cerrar una cuenta que incumpla gravemente estos Términos, ponga en
          riesgo la seguridad del Servicio o de otros usuarios, o cuando lo ordene una autoridad.
          Salvo urgencia, te avisamos antes, te explicamos el motivo y te damos la posibilidad de
          responder y de llevarte tu Contenido.
        </P>
      </>
    ),
  },
  {
    id: "cambios",
    title: "Cambios en estos Términos",
    body: (
      <P>
        Podemos actualizar estos Términos para reflejar cambios en el Servicio o en la ley. Si el
        cambio es importante, te avisamos por email o dentro de la app con al menos 15 días de
        anticipación. Si seguís usando el Servicio después de esa fecha, se entiende que aceptás la
        nueva versión; si no estás de acuerdo, podés dar de baja tu cuenta antes de que entre en
        vigencia. La fecha y la versión vigentes figuran arriba de esta página.
      </P>
    ),
  },
  {
    id: "jurisdiccion",
    title: "Ley aplicable y jurisdicción",
    body: (
      <>
        <P>
          Estos Términos se rigen por las leyes de la República Argentina. Ante cualquier
          diferencia, te proponemos primero escribirnos a {mail} para buscar una solución.
        </P>
        <P>
          Si usás el Servicio como consumidor, son competentes los tribunales del lugar donde
          recibís el Servicio, que es tu domicilio, según el artículo 1109 del Código Civil y
          Comercial; cualquier pacto en contrario se tiene por no escrito. En los demás casos, son
          competentes los tribunales ordinarios del Departamento Judicial de Dolores, provincia de
          Buenos Aires. También podés acudir a la autoridad de defensa del consumidor de tu
          jurisdicción.
        </P>
      </>
    ),
  },
  {
    id: "contacto",
    title: "Contacto",
    body: (
      <P>
        Para consultas sobre estos Términos, avisos de seguridad o pedidos sobre tu cuenta,
        escribinos a {mail}. Respondemos dentro de los 10 días hábiles.
      </P>
    ),
  },
];

export function TermsPage() {
  return (
    <LegalDocument
      kind="terms"
      title="Términos y condiciones"
      intro={
        <p className="m-0">
          Las reglas para usar Sancle: qué te ofrecemos, qué esperamos de vos y cómo cuidamos lo que
          cargás. Están escritas para que se entiendan sin ser abogado.
        </p>
      }
      summary={SUMMARY}
      sections={SECTIONS}
    />
  );
}
