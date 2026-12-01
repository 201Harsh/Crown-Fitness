'use client';

import { useState } from 'react';
import { MemberDetail, MemberForm, PaymentForm, RenewForm } from './forms';
import { useWorkspace } from './store';
import { Modal } from './ui';

type Mode = 'detail' | 'renew' | 'pay' | 'edit';

/** One dialog for a member, reachable from any list: details, renew, record a payment or edit. */
export function useMemberModal() {
  const { data } = useWorkspace();
  const [state, setState] = useState<{ id: string; mode: Mode } | null>(null);
  const member = state ? data.members.find((item) => item.id === state.id) : undefined;
  const close = () => setState(null);
  const titles: Record<Mode, string> = { detail: member?.name ?? '', renew: `Renew ${member?.name ?? ''}`, pay: `Payment from ${member?.name ?? ''}`, edit: `Edit ${member?.name ?? ''}` };

  const modal = (
    <Modal title={state ? titles[state.mode] : ''} open={Boolean(member)} onClose={close} wide={state?.mode === 'detail'}>
      {member && state?.mode === 'detail' && (
        <MemberDetail
          member={member}
          onRenew={() => setState({ id: member.id, mode: 'renew' })}
          onPay={() => setState({ id: member.id, mode: 'pay' })}
          onEdit={() => setState({ id: member.id, mode: 'edit' })}
        />
      )}
      {member && state?.mode === 'renew' && <RenewForm member={member} onDone={close} />}
      {member && state?.mode === 'pay' && <PaymentForm member={member} onDone={close} />}
      {member && state?.mode === 'edit' && <MemberForm member={member} onDone={close} />}
    </Modal>
  );

  return { open: (id: string, mode: Mode = 'detail') => setState({ id, mode }), modal };
}
