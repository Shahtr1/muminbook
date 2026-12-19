import { useToast, type ToastId } from './toast';
import { useRef } from 'react';
import { useRetryToast } from './useRetryToast';

export const useXToast = () => {
  const toast = useToast();
  const toastIdRef = useRef<ToastId | null>(null);
  const retryToast = useRetryToast();

  const success = (message) => {
    stopLoading();
    toast({
      title: message,
      status: 'success',
      position: 'bottom',
      duration: 3000,
      isClosable: true,
    });
  };

  const info = (message: string) => {
    stopLoading();
    toast({
      title: message,
      status: 'info',
      position: 'bottom',
      duration: 6000,
      isClosable: true,
    });
  };

  const error = (err) => {
    let message = 'Something went wrong!';
    if (err?.message) {
      message = err.message;
    }
    if (err && err.errors && err.errors.length > 0) {
      message = err.errors[0].message;
    }
    stopLoading();
    toast({
      title: message,
      status: 'error',
      position: 'bottom',
      duration: 3000,
      isClosable: true,
    });
  };

  // Show a retry toast with a single Retry action
  const errorWithRetry = (message, onRetry, status = 'error') => {
    stopLoading();
    return retryToast(message, onRetry, status);
  };

  const startLoading = (message = 'Processing...') => {
    if (!toastIdRef.current) {
      toastIdRef.current = toast({
        title: message,
        status: 'loading',
        position: 'bottom',
        isClosable: false,
        duration: null,
      });
    }
  };

  const stopLoading = () => {
    if (toastIdRef.current) {
      toast.close(toastIdRef.current);
      toastIdRef.current = null;
    }
  };

  const notify = (isPending, isSuccess, isError, message = 'Processing...') => {
    if (isPending) startLoading(message);
    if (isSuccess || isError) stopLoading();
  };

  return {
    success,
    info,
    error,
    errorWithRetry,
    startLoading,
    stopLoading,
    notify,
  };
};
