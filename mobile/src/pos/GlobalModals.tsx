import DishModal from './DishModal';
import { AppDialog } from './AppDialog';
import OrderPopup from './OrderPopup';
import SettlementModal from './SettlementModal';

// Mounted once in app/_layout.tsx. Each modal reads its own open/close state from usePos().
export function GlobalModals() {
  return (
    <>
      <DishModal />
      <OrderPopup />
      <SettlementModal />
      <AppDialog />
    </>
  );
}
