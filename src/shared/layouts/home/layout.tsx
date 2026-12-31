'use client';

import type { Breakpoint } from '@mui/material/styles';

import { merge } from 'es-toolkit';
import { Logo } from '@/shared/components/logo';
import AppFooter from '@/shared/components/Footer';
import { RouterLink } from '@/core/routes/components';
import useAuth from '@/modules/auth/contexts/hooks/useAuth';
import { CartIcon } from '@/modules/product-catalog/components';
import { SearchProvider } from '@/shared/contexts/SearchContext';
import { useCart } from '@/modules/product-catalog/contexts/CartContext';
import { CartDrawer } from '@/modules/product-catalog/components/cart-drawer';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Fab from '@mui/material/Fab';
import Tooltip from '@mui/material/Tooltip';
import { useTheme, alpha } from '@mui/material/styles';
import LoginIcon from '@mui/icons-material/Login';
import ContactSupportOutlinedIcon from '@mui/icons-material/ContactSupportOutlined';

import { homeLayoutVars } from './css-vars';
import { layoutClasses } from '../core/classes';
import { _account } from '../nav-config-account';
import { MainSection } from '../core/main-section';
import { HeaderSection } from '../core/header-section';
import { LayoutSection } from '../core/layout-section';
import { AccountPopover } from '../components/account-popover';
import { HeaderSearchBar } from '../components/header-search-bar';

import type { MainSectionProps } from '../core/main-section';
import type { HeaderSectionProps } from '../core/header-section';
import type { LayoutSectionProps } from '../core/layout-section';

// ----------------------------------------------------------------------

type LayoutBaseProps = Pick<LayoutSectionProps, 'sx' | 'children' | 'cssVars'>;

export type HomeLayoutProps = LayoutBaseProps & {
  layoutQuery?: Breakpoint;
  slotProps?: {
    header?: HeaderSectionProps;
    main?: MainSectionProps;
  };
};

export function HomeLayout({
  sx,
  cssVars,
  children,
  slotProps,
  layoutQuery = 'lg',
}: HomeLayoutProps) {
  const theme = useTheme();
  const { user } = useAuth();
  const { totalItems, openDrawer } = useCart();

  const renderHeader = () => {
    const headerSlotProps: HeaderSectionProps['slotProps'] = {
      container: {
        maxWidth: false,
      },
    };

    const headerSlots: HeaderSectionProps['slots'] = {
      topArea: (
        <Alert severity="info" sx={{ display: 'none', borderRadius: 0 }}>
          This is an info Alert.
        </Alert>
      ),
      leftArea: (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, ml: { xs: -1, md: -2 } }}>
          <Logo sx={{ width: { xs: 100, sm: 120, md: 140 }, height: { xs: 40, md: 48 }, mb: 0 }} />
        </Box>
      ),
      centerArea: (
        <HeaderSearchBar
          sx={{
            display: { xs: 'none', md: 'flex' },
            px: 2,
            height: 44,
            width: { xs: 1, md: 0.65 },
            borderRadius: 2,
            border: (t: any) => `1px solid ${t.palette.divider}`,
            bgcolor: 'background.paper',
          }}
        />
      ),
      rightArea: (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, md: 1.5 } }}>
          {user ? (
            <>
              <CartIcon totalItems={totalItems} onClick={openDrawer} />
              <AccountPopover data={_account} />
            </>
          ) : (
            <>
              <CartIcon totalItems={totalItems} onClick={openDrawer} />
              <Button
                component={RouterLink}
                href="/sign-in"
                variant="contained"
                size="small"
                startIcon={<LoginIcon />}
                aria-label="Sign in"
                sx={{
                  bgcolor: 'primary.contrastText',
                  color: 'primary.main',
                  '&:hover': { bgcolor: 'primary.contrastText', opacity: 0.92 },
                  '& .MuiButton-startIcon': { mr: { xs: 0, sm: 0.5 } },
                  '& .MuiButton-endIcon': { display: 'none' },
                  px: { xs: 1, sm: 1.5 },
                  minWidth: { xs: 0, sm: 64 },
                }}
              >
                <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>Sign In</Box>
              </Button>
            </>
          )}
        </Box>
      ),
      bottomArea: (
        <Box
          sx={{
            display: { xs: 'flex', md: 'none' },
            px: 2,
            pb: 1.5,
            width: '100%',
            borderTop: (t: any) => `1px solid ${alpha(t.palette.primary.contrastText, 0.15)}`,
          }}
        >
          <HeaderSearchBar
            sx={{
              width: 1,
              height: 40,
              px: 1.5,
              borderRadius: 2,
              border: (t: any) => `1px solid ${t.palette.divider}`,
              bgcolor: 'background.paper',
            }}
          />
        </Box>
      ),
    };

    return (
      <HeaderSection
        disableElevation
        disableOffset={false}
        layoutQuery={layoutQuery}
        {...slotProps?.header}
        slots={{ ...headerSlots, ...slotProps?.header?.slots }}
        slotProps={merge(headerSlotProps, slotProps?.header?.slotProps ?? {}) as HeaderSectionProps['slotProps']}
        sx={[
          {
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            // Lock --color to white so useScrollOffsetTop can never override
            // the icon/text colour when the user scrolls down.
            '--color': 'var(--palette-primary-contrastText, #fff)',
            // Override the scroll-offset backdrop so it stays on-brand:
            // the ::before blur layer uses primary.main at high opacity
            // instead of the default background.default, preventing washout.
            '&::before': {
              backgroundColor: (t: any) => alpha(t.palette.primary.main, 0.92),
            },
          },
          ...(Array.isArray(slotProps?.header?.sx)
            ? (slotProps?.header?.sx ?? [])
            : [slotProps?.header?.sx]),
        ]}
      />
    );
  };

  const renderFooter = () => <AppFooter />;

  const renderMain = () => <MainSection {...slotProps?.main}>{children}</MainSection>;

  return (
    <SearchProvider>
      <CartDrawer />
      <Tooltip title="Request a Product" placement="left">
        <Fab
          component={RouterLink}
          href="/product-enquiry"
          variant="extended"
          aria-label="Request an unavailable product"
          sx={{
            position: 'fixed',
            right: { xs: 16, sm: 24 },
            bottom: { xs: 20, sm: 28 },
            zIndex: theme.zIndex.speedDial,
            gap: 1,
            px: 2,
            color: '#281300',
            bgcolor: '#FF9D00',
            whiteSpace: 'nowrap',
            animation: 'requestProductPulse 2.4s ease-in-out infinite',
            '@keyframes requestProductPulse': {
              '0%, 100%': {
                boxShadow: '0 4px 16px rgba(255, 126, 0, 0.3)',
                backgroundColor: '#FF9D00',
              },
              '50%': {
                boxShadow: '0 4px 26px 6px rgba(255, 106, 0, 0.65)',
                backgroundColor: '#FFB52E',
              },
            },
            '& .MuiSvgIcon-root': {
              filter: 'drop-shadow(0 0 5px rgba(255, 75, 0, 0.9))',
            },
            '&:hover': { bgcolor: '#FFC04D' },
            '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
          }}
        >
          <ContactSupportOutlinedIcon />
          Request a Product
        </Fab>
      </Tooltip>
      <LayoutSection
        /** **************************************
         * @Header
         *************************************** */
        headerSection={renderHeader()}
        /** **************************************
         * @Footer
         *************************************** */
        footerSection={renderFooter()}
        /** **************************************
         * @Styles
         *************************************** */
        cssVars={{ ...homeLayoutVars(theme), ...cssVars }}
        sx={[
          {
            [`& .${layoutClasses.sidebarContainer}`]: {
              [theme.breakpoints.up(layoutQuery)]: {
                pl: 'var(--layout-nav-vertical-width)',
                transition: theme.transitions.create(['padding-left'], {
                  easing: 'var(--layout-transition-easing)',
                  duration: 'var(--layout-transition-duration)',
                }),
              },
            },
          },
          ...(Array.isArray(sx) ? sx : [sx]),
        ]}
      >
        {renderMain()}
      </LayoutSection>
    </SearchProvider>
  );
}
