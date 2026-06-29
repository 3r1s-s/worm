export default function workingModal(params, closeThisModal, modalWrapper) {
    const label = modalWrapper.querySelector('#working-label');
    if (label && params?.label) label.textContent = params.label;
    return params?.onDismiss ?? (() => { });
}
