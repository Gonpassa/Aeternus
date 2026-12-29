import type { ReactNode } from 'react';
import { Box } from '@chakra-ui/react';

export interface SideColumnLayoutProps {
  children: ReactNode;
  // The right column. Under 1024px it sits under the main column; a page that places its card
  // itself on a narrow screen passes it only when useMediaQuery(breakpoints.from('lg')) is true.
  aside?: ReactNode;
}

// Two columns from 1024px: the main column up to 640px and a right column of 300px (340px from
// 1280px), 32px apart. The right column stays in view while the main column scrolls and
// scrolls inside itself when it is taller than the window. Sits inside PageContainer maxW="wide".
export function SideColumnLayout({ children, aside }: SideColumnLayoutProps) {
  return (
    <Box
      display={{ base: 'block', lg: 'flex' }}
      alignItems="flex-start"
      gap="8"
      maxW={{ base: '640px', lg: 'none' }}
      mx="auto"
    >
      <Box flex="1" minW="0" maxW="640px">
        {children}
      </Box>
      {aside && (
        <Box
          mt={{ base: '6', lg: '0' }}
          w={{ base: 'auto', lg: '300px', xl: '340px' }}
          flexShrink="0"
          position={{ base: 'static', lg: 'sticky' }}
          top="0"
          maxH={{ base: 'none', lg: 'calc(100vh - 6rem)' }}
          overflowY={{ base: 'visible', lg: 'auto' }}
        >
          {aside}
        </Box>
      )}
    </Box>
  );
}
