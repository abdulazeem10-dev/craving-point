import { restaurantIdOf } from '../../api/client';
import { askToken, openSession } from '../../api/session';
import { withManagementLock } from '../../components/ManagementLock';
import { ManageScreen, Panel } from '../../components/manage/ManageScreen';
import { NewPassword } from '../../components/NewPassword';
import { currentToken, useAuthStore } from '../../store/authStore';
import { showToast } from '../../store/toastStore';

/** Admin → Password: the owner's sign-in password. */
function PasswordScreen() {
  return (
    <ManageScreen title="Password" subtitle="Admin · owner sign-in" fallback="/manage/settings" maxWidth={540}>
      <Panel title="Change password" note="Changing it signs you out on every other device.">
        <NewPassword
          token={currentToken()}
          onDone={async (password) => {
            // The server ended this sign-in too: sign in again with the new password.
            const { lastLogin, remember } = useAuthStore.getState();
            const login = restaurantIdOf(currentToken()) ?? lastLogin;
            const answer = await askToken(login, password);
            await openSession(answer.token, remember, lastLogin || login);
            showToast('Password changed');
          }}
        />
      </Panel>
    </ManageScreen>
  );
}

export default withManagementLock(PasswordScreen);
