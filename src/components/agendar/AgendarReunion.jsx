import { useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Box, Container, Typography, styled } from '@mui/material';
import { WhatsApp } from '@mui/icons-material';
import PrimaryButton from '../common/PrimaryButton';
import { CAL_THEME, CAL_THEMES, getWhatsAppUrl } from '../../config/contact';
import { sanitizeEmail, sanitizeInstitucion } from './sanitizeParams';
import frameImage from '../../assets/Medida-frame-Hero-distintas-secciones-Desktop.webp';
import frameImage2 from '../../assets/Frame4343.webp';

// Evento público de Cal.com (sin claves ni tokens).
const CAL_BOOKING_URL = 'https://cal.com/aegatech/demo-foredu';

const PAGE_TITLE = 'Agendá una demo de ForEdu | AegaTech';
const PAGE_DESCRIPTION =
  'Reservá una conversación de 20 minutos con AegaTech para conocer cómo gestionan hoy la parte académica de tu institución.';

const Hero = styled(Box)(({ theme }) => ({
  position: 'relative',
  minHeight: 320,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  overflow: 'hidden',
  color: theme.palette.common.white,
  textAlign: 'center',
  // El header se superpone al hero: el padding superior suma la altura del header (88px móvil / 112px escritorio).
  padding: theme.spacing(17, 2, 6),
  [theme.breakpoints.up('md')]: { padding: theme.spacing(20, 2, 6) },
  '& > img': {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
}));

const CalCard = styled(Box)(({ theme }) => ({
  background: `url(${frameImage2})`,
  backgroundSize: 'cover',
  backgroundPosition: 'center',
  padding: theme.spacing(2),
  width: '100%',
  maxWidth: 953,
  margin: '0 auto',
  borderRadius: theme.shape.borderRadius,
}));

const CalBody = styled(Box)(({ theme }) => ({
  backgroundColor: theme.palette.common.white,
  borderRadius: '15px',
  padding: theme.spacing(1),
  boxShadow: theme.shadows[3],
  [theme.breakpoints.up('sm')]: { padding: theme.spacing(2) },
}));

/** Pone título, descripción y robots de la página y restaura los valores previos al salir. */
function usePageMeta({ title, description, robots }) {
  useEffect(() => {
    const previousTitle = document.title;
    const restores = [];
    const setMeta = (name, content) => {
      let meta = document.querySelector(`meta[name="${name}"]`);
      if (meta) {
        const previous = meta.getAttribute('content');
        restores.push(() => meta.setAttribute('content', previous ?? ''));
      } else {
        meta = document.createElement('meta');
        meta.setAttribute('name', name);
        document.head.appendChild(meta);
        restores.push(() => meta.remove());
      }
      meta.setAttribute('content', content);
    };
    document.title = title;
    setMeta('description', description);
    setMeta('robots', robots);
    return () => {
      document.title = previousTitle;
      restores.forEach((restore) => restore());
    };
  }, [title, description, robots]);
}

export default function AgendarReunion() {
  const [searchParams] = useSearchParams();
  usePageMeta({ title: PAGE_TITLE, description: PAGE_DESCRIPTION, robots: 'noindex, nofollow' });

  const institucion = sanitizeInstitucion(searchParams.get('institucion'));
  const email = sanitizeEmail(searchParams.get('email'));
  const themeParam = searchParams.get('theme');
  const theme = CAL_THEMES.includes(themeParam) ? themeParam : CAL_THEME;

  // Datos precargados: solo se agregan los que vienen y son válidos.
  const calUrl = useMemo(() => {
    const params = new URLSearchParams({ embed: 'true', layout: 'month_view' });
    if (institucion) params.set('institucion', institucion);
    if (email) params.set('email', email);
    if (theme !== 'auto') params.set('theme', theme);
    return `${CAL_BOOKING_URL}?${params.toString()}`;
  }, [institucion, email, theme]);

  const whatsappUrl = getWhatsAppUrl(
    institucion
      ? `Hola, quiero contarles mi caso. Soy de ${institucion}.`
      : 'Hola, quiero contarles mi caso.'
  );

  return (
    <>
      <Hero>
        <img src={frameImage} alt="" aria-hidden="true" />
        <Box sx={{ position: 'relative', maxWidth: 800 }}>
          <Typography variant="h1" component="h1" sx={{ mb: 2 }}>
            Agendá tu demo de ForEdu
          </Typography>
          <Typography variant="h5" component="p" sx={{ color: 'common.white' }}>
            Es una conversación de 20 minutos para conocer cómo gestionan hoy la parte académica.
          </Typography>
          {institucion && (
            <Typography variant="body1" sx={{ mt: 2, opacity: 0.9 }}>
              Reunión para: <strong>{institucion}</strong>
            </Typography>
          )}
        </Box>
      </Hero>

      <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
        <CalCard>
          <CalBody>
            <Box
              component="iframe"
              src={calUrl}
              title="Calendario para agendar la demo de ForEdu"
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              sx={{
                display: 'block',
                width: '100%',
                height: { xs: 760, md: 670 },
                border: 0,
                borderRadius: '10px',
              }}
            />
          </CalBody>
        </CalCard>

        <Box sx={{ textAlign: 'center', mt: { xs: 4, md: 5 } }}>
          <Typography variant="body1" sx={{ mb: 2 }}>
            ¿No encontrás un horario que te sirva?
          </Typography>
          <PrimaryButton
            component="a"
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            startIcon={<WhatsApp />}
          >
            Escribinos por WhatsApp
          </PrimaryButton>
        </Box>
      </Container>
    </>
  );
}
