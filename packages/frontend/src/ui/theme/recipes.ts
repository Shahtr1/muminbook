const outlineInput = {
  focusVisibleRing: 'none',
  borderRadius: 'sm',
  borderWidth: '1px',
  borderColor: {
    base: 'gray.300',
    _dark: 'whiteAlpha.500',
  },
  bg: {
    base: 'white',
    _dark: 'gray.800',
  },
  color: {
    base: 'text.primary',
    _dark: 'whiteAlpha.900',
  },
  _placeholder: {
    color: {
      base: 'text.secondary',
      _dark: 'whiteAlpha.600',
    },
  },
  _focus: {
    borderColor: 'brand.500',
    boxShadow: 'none',
  },
};

export const recipes = {
  icon: { base: { boxSize: '1em' } },
  button: {
    base: {
      fontWeight: '500',
      borderRadius: 'sm',
      lineHeight: 1.2,
      _disabled: { opacity: 0.4 },
    },
    variants: {
      variant: {
        ghost: {
          color: 'var(--muminbook-ghost-button-color)',
          _hover: {
            bg: { base: 'brand.50', _dark: 'rgba(151, 237, 230, 0.12)' },
          },
          _active: {
            bg: { base: 'brand.100', _dark: 'rgba(151, 237, 230, 0.24)' },
          },
        },
        plain: {
          color: { base: 'brand.500', _dark: 'brand.200' },
        },
        solid: {
          bg: {
            base: 'brand.500',
            _dark: 'brand.400',
          },
          color: 'white',
          _hover: {
            bg: {
              base: 'brand.600',
              _dark: 'brand.300',
            },
          },
          _active: {
            bg: {
              base: 'brand.700',
              _dark: 'brand.200',
            },
          },
        },
        outline: {
          borderColor: {
            base: 'brand.500',
            _dark: 'whiteAlpha.700',
          },
          color: {
            base: 'brand.500',
            _dark: 'whiteAlpha.900',
          },
          _hover: {
            bg: {
              base: 'gray.100',
              _dark: 'whiteAlpha.300',
            },
          },
          _active: {
            bg: {
              base: 'gray.200',
              _dark: 'whiteAlpha.400',
            },
          },
        },
        secondary: {
          bg: {
            base: 'secondary.400',
            _dark: 'secondary.500',
          },
          color: 'white',
          _hover: {
            bg: {
              base: 'secondary.500',
              _dark: 'secondary.600',
            },
          },
          _active: {
            bg: {
              base: 'secondary.600',
              _dark: 'secondary.700',
            },
          },
        },
        danger: {
          bg: {
            base: 'red.500',
            _dark: 'red.400',
          },
          color: 'white',
          _hover: {
            bg: {
              base: 'red.600',
              _dark: 'red.300',
            },
          },
          _active: {
            bg: {
              base: 'red.700',
              _dark: 'red.200',
            },
          },
        },
      },
      size: {
        xs: {
          h: 6,
          minW: 6,
          px: 2,
          fontSize: 'xs',
          lineHeight: 1.2,
        },
        sm: {
          h: 8,
          minW: 8,
          px: 3,
          fontSize: 'sm',
          lineHeight: 1.2,
        },
        md: {
          h: 10,
          minW: 10,
          px: 4,
          fontSize: 'md',
          lineHeight: 1.2,
        },
        lg: {
          h: 12,
          minW: 12,
          px: 6,
          fontSize: 'lg',
          lineHeight: 1.2,
        },
      },
    },
    defaultVariants: {
      size: 'md',
      variant: 'solid',
    },
  },
  link: {
    base: {
      display: 'inline',
      color: {
        base: 'brand.500',
        _dark: 'brand.300',
      },
      fontWeight: '600',
      textDecoration: 'none',
      _hover: {
        textDecoration: 'underline',
        color: {
          base: 'brand.600',
          _dark: 'brand.400',
        },
      },
      _focus: {
        outline: 'none',
        boxShadow: {
          base: '0 0 0 2px brand.200',
          _dark: '0 0 0 2px brand.500',
        },
      },
      _active: {
        color: {
          base: 'brand.700',
          _dark: 'brand.500',
        },
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
  input: {
    base: {
      fontWeight: 'normal',
      lineHeight: 1.5,
    },
    variants: {
      size: {
        xs: { height: 6, px: 2, fontSize: 'xs', lineHeight: 1.5 },
        sm: { height: 8, px: 3, fontSize: 'sm', lineHeight: 1.5 },
        md: { height: 10, px: 4, fontSize: 'md', lineHeight: 1.5 },
        lg: { height: 12, px: 4, fontSize: 'lg', lineHeight: 1.5 },
      },
      variant: {
        outline: outlineInput,
        wn: {
          ...outlineInput,
          bg: {
            base: 'wn.bg_content.light',
            _dark: 'wn.bg_content.dark',
          },
        },
        filled: {
          borderRadius: 'sm',
          bg: {
            base: 'gray.100',
            _dark: 'gray.700',
          },
          color: {
            base: 'text.primary',
            _dark: 'whiteAlpha.900',
          },
          _placeholder: {
            color: {
              base: 'text.secondary',
              _dark: 'whiteAlpha.600',
            },
          },
          _focus: {
            bg: {
              base: 'white',
              _dark: 'gray.800',
            },
            borderColor: 'brand.500',
            boxShadow: 'none',
          },
        },
      },
    },
    defaultVariants: {
      variant: 'outline',
    },
  },
  text: {
    base: {
      color: 'var(--muminbook-text-color)',
      fontWeight: 'small',
    },
    variants: {
      variant: {
        heading: {
          lineHeight: 'short',
        },
        body: {
          fontWeight: 'small',
        },
        subtle: {
          color: 'var(--muminbook-subtle-text-color)',
          fontSize: 'sm',
        },
        wn: {
          color: {
            base: 'wn.bold.light',
            _dark: 'wn.bold.dark',
          },
          fontSize: 'text13',
        },
      },
    },
    defaultVariants: {
      variant: 'body',
    },
  },
  heading: {
    base: { fontWeight: 'bold', lineHeight: 1.2 },
    variants: {
      size: {
        xs: { fontSize: 'sm', lineHeight: 1.2 },
        sm: { fontSize: 'md', lineHeight: 1.2 },
        md: { fontSize: 'xl', lineHeight: 1.2 },
        lg: {
          fontSize: { base: '2xl', md: '3xl' },
          lineHeight: { base: 1.33, md: 1.2 },
        },
        xl: {
          fontSize: { base: '3xl', md: '4xl' },
          lineHeight: { base: 1.33, md: 1.2 },
        },
        '2xl': {
          fontSize: { base: '4xl', md: '5xl' },
          lineHeight: { base: 1.2, md: 1 },
        },
        '3xl': { fontSize: { base: '5xl', md: '6xl' }, lineHeight: 1 },
        '4xl': { fontSize: { base: '6xl', md: '7xl' }, lineHeight: 1 },
      },
    },
  },
};

export const slotRecipes = {
  alert: {
    base: {
      root: {
        width: 'fit-content',
        maxWidth: '100%',
        overflowWrap: 'anywhere',
        borderRadius: 'sm',
        fontSize: 'sm',
      },
    },
    variants: {
      variant: {
        subtle: {
          root: {
            borderRadius: 'sm',
          },
        },
        solid: {
          root: {
            borderRadius: 'sm',
          },
        },
        leftAccent: {
          root: {
            borderRadius: 'sm',
          },
        },
        topAccent: {
          root: {
            borderRadius: 'sm',
          },
        },
      },
    },
  },
  checkbox: {
    base: {
      control: {
        borderColor: {
          base: 'gray.400',
          _dark: 'whiteAlpha.600',
        },
        bg: {
          base: 'white',
          _dark: 'gray.800',
        },
        _checked: {
          bg: {
            base: 'brand.500',
            _dark: 'brand.400',
          },
          borderColor: {
            base: 'brand.500',
            _dark: 'brand.400',
          },
          color: 'white',
        },
        _hover: {
          borderColor: {
            base: 'brand.600',
            _dark: 'brand.300',
          },
        },
        _focus: {
          boxShadow: {
            base: '0 0 0 2px brand.200',
            _dark: '0 0 0 2px brand.700',
          },
        },
      },
      label: {
        fontWeight: 'medium',
        color: {
          base: 'text.primary',
          _dark: 'whiteAlpha.900',
        },
      },
    },
  },
  dialog: {
    base: {
      backdrop: {
        bg: {
          base: 'blackAlpha.400',
          _dark: 'blackAlpha.700',
        },
        backdropFilter: 'blur(2px)',
      },
      content: {
        borderRadius: 'sm',
        bg: {
          base: 'white',
          _dark: 'gray.800',
        },
        border: '1px solid',
        borderColor: {
          base: 'gray.300',
          _dark: 'whiteAlpha.500',
        },
        boxShadow: 'lg',
      },
      header: {
        fontWeight: '600',
        color: {
          base: 'text.primary',
          _dark: 'whiteAlpha.900',
        },
        borderBottom: '1px solid',
        borderColor: {
          base: 'gray.300',
          _dark: 'whiteAlpha.500',
        },
      },
      body: {
        color: {
          base: 'text.primary',
          _dark: 'whiteAlpha.900',
        },
      },
      footer: {
        borderTop: '1px solid',
        borderColor: {
          base: 'gray.300',
          _dark: 'whiteAlpha.500',
        },
      },
      closeButton: {
        color: {
          base: 'text.secondary',
          _dark: 'whiteAlpha.700',
        },
        _hover: {
          bg: {
            base: 'gray.100',
            _dark: 'whiteAlpha.200',
          },
        },
      },
    },
    defaultVariants: {
      size: 'md',
      placement: 'center',
    },
  },
  field: {
    base: {
      root: { gap: 0 },
      label: {
        width: '100%',
        lineHeight: 1.5,
        fontSize: 'sm',
        fontWeight: 'medium',
        color: {
          base: 'text.primary',
          _dark: 'whiteAlpha.900',
        },
        mb: 1,
      },
    },
  },
  menu: {
    base: {
      content: {
        borderRadius: 'sm',
        bg: {
          base: 'white',
          _dark: 'gray.800',
        },
        boxShadow: 'sm',
      },
      item: {
        fontSize: 'sm',
        color: {
          base: 'gray.600',
          _dark: 'whiteAlpha.700',
        },
        bg: 'transparent',
      },
    },
    variants: {
      variant: {
        underline: {
          item: {
            _hover: {
              bg: 'transparent',
              textDecoration: 'underline',
              borderRadius: 'sm',
            },
          },
        },
        background: {
          item: {
            _hover: {
              bg: {
                base: 'gray.100',
                _dark: 'gray.700',
              },
              color: {
                base: 'gray.900',
                _dark: 'white',
              },
              borderRadius: 'sm',
            },
          },
        },
        wn: {
          content: {
            bg: { base: 'wn.bg.light', _dark: 'wn.bg.dark' },
            minW: '120px',
            p: 0,
            boxShadow: 'none',
          },
          item: {
            p: 0,
            cursor: 'pointer',
            borderRadius: 'none',
            _highlighted: {
              bg: { base: 'wn.icon.hover.light', _dark: 'wn.icon.hover.dark' },
            },
          },
        },
      },
    },
    defaultVariants: {
      variant: 'background',
    },
  },
  nativeSelect: {
    base: {
      field: { fontWeight: 'normal', lineHeight: 'normal' },
    },
    variants: {
      size: {
        xs: { field: { height: 6, ps: 2, fontSize: 'xs' } },
        sm: { field: { height: 8, ps: 3, fontSize: 'sm' } },
        md: { field: { height: 10, ps: 4, fontSize: 'md' } },
        lg: { field: { height: 12, ps: 4, fontSize: 'lg' } },
      },
      variant: {
        outline: {
          field: {
            borderRadius: 'sm',
            borderColor: {
              base: 'gray.300',
              _dark: 'whiteAlpha.500',
            },
            bg: {
              base: 'white',
              _dark: 'gray.800',
            },
            color: {
              base: 'text.primary',
              _dark: 'whiteAlpha.900',
            },
            _placeholder: {
              color: {
                base: 'text.secondary',
                _dark: 'whiteAlpha.600',
              },
            },
            _focus: {
              borderColor: 'brand.500',
              boxShadow: 'none',
            },
          },
          indicator: {
            color: {
              base: 'gray.600',
              _dark: 'whiteAlpha.700',
            },
          },
        },
        filled: {
          field: {
            borderRadius: 'sm',
            bg: {
              base: 'gray.100',
              _dark: 'gray.700',
            },
            color: {
              base: 'text.primary',
              _dark: 'whiteAlpha.900',
            },
            _placeholder: {
              color: {
                base: 'text.secondary',
                _dark: 'whiteAlpha.600',
              },
            },
            _focus: {
              bg: {
                base: 'white',
                _dark: 'gray.800',
              },
              borderColor: 'brand.500',
              boxShadow: 'none',
            },
          },
        },
      },
    },
    defaultVariants: {
      variant: 'outline',
    },
  },
  radioGroup: {
    base: {
      itemText: {
        color: {
          base: 'text.primary',
          _dark: 'whiteAlpha.900',
        },
        flexDirection: 'row-reverse',
        fontWeight: 'small',
      },
      itemControl: {
        borderWidth: '2px',
        borderColor: {
          base: 'gray.400',
          _dark: 'whiteAlpha.600',
        },
        bg: {
          base: 'white',
          _dark: 'gray.800',
        },
        _checked: {
          bg: {
            base: 'brand.500',
            _dark: 'brand.400',
          },
          borderColor: {
            base: 'brand.500',
            _dark: 'brand.400',
          },
          color: 'white',
          _hover: {
            borderColor: 'brand.500',
            bg: {
              base: 'brand.500',
              _dark: 'brand.400',
            },
          },
          _focus: {
            boxShadow: {
              base: '0 0 0 2px brand.500',
              _dark: '0 0 0 2px brand.400',
            },
            bg: {
              base: 'brand.500',
              _dark: 'brand.400',
            },
          },
        },
        _hover: {
          borderColor: {
            base: 'brand.500',
            _dark: 'brand.400',
          },
        },
        _focus: {
          boxShadow: {
            base: '0 0 0 2px brand.500',
            _dark: '0 0 0 2px brand.400',
          },
        },
      },
    },
    variants: {
      size: {
        sm: {
          itemText: {
            fontSize: 'sm',
            fontWeight: 'small',
          },
        },
        xs: {
          itemText: {
            fontSize: 'xs',
          },
        },
      },
    },
    defaultVariants: {
      size: 'sm',
    },
  },
  tooltip: {
    variants: {
      variant: {
        inverted: {
          content: {
            bg: {
              base: 'wn.bg.light',
              _dark: 'wn.bg.dark',
            },
            color: {
              base: 'wn.bold.light',
              _dark: 'wn.bold.dark',
            },
            border: '1px solid',
            borderColor: {
              base: 'wn.icon.light',
              _dark: 'wn.icon.dark',
            },
            fontSize: 'text12',
          },
        },
      },
    },
  },
};
