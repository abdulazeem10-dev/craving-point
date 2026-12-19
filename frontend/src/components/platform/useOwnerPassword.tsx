import { useState } from 'react';

import { change, loginSecret, platformApi, restaurantPath, type Restaurant } from '../../store/platformStore';
import { SecretCard, type Secret } from '../manage/SecretCard';
import { ConfirmDialog } from '../PopCard';

/** Asks, then makes a new temporary password for an owner and shows it once. Draw `dialogs` on the page. */
export function useOwnerPassword() {
  const [asking, setAsking] = useState<Restaurant | null>(null);
  const [secret, setSecret] = useState<Secret | null>(null);

  const reset = (r: Restaurant) => {
    setAsking(null);
    void change(async () => {
      const { temporaryPassword } = await platformApi<{ temporaryPassword: string }>(`${restaurantPath(r)}/reset-password`, {
        method: 'POST',
      });
      setSecret(loginSecret('Temporary password generated', r, temporaryPassword));
    });
  };

  const dialogs = (
    <>
      {asking ? (
        <ConfirmDialog
          title="Reset owner password?"
          message={`Generate a new temporary password for ${asking.ownerName} at ${asking.name}? Their old password stops working.`}
          confirmLabel="Generate password"
          onConfirm={() => reset(asking)}
          onCancel={() => setAsking(null)}
        />
      ) : null}
      {secret ? <SecretCard secret={secret} onClose={() => setSecret(null)} /> : null}
    </>
  );
  return { askReset: setAsking, dialogs };
}
