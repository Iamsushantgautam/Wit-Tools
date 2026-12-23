import React, { useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Copy,
  GripVertical,
  ImagePlus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { SAMPLE_UPLOAD_IMAGES } from './mockShopifyData';

function SettingField({
  field,
  value,
  onChange,
  mockData,
  onRegisterBlobUrl,
}) {
  const fileRef = useRef(null);

  if (!field || typeof field !== 'object') return null;

  if (field.type === 'header') {
    return (
      <div className="slp-schema-header">
        <span>{field.content || 'Settings Group'}</span>
      </div>
    );
  }

  if (field.type === 'paragraph') {
    return <p className="slp-schema-paragraph">{field.content}</p>;
  }

  const label = field.label || field.id;
  const val = value ?? field.default ?? '';

  const renderControl = () => {
    switch (field.type) {
      case 'checkbox':
        return (
          <label className="slp-checkbox-row">
            <input
              type="checkbox"
              checked={Boolean(val)}
              onChange={(e) => onChange(e.target.checked)}
            />
            <span>{label}</span>
          </label>
        );

      case 'textarea':
      case 'richtext':
      case 'html':
      case 'liquid':
        return (
          <textarea
            className="slp-input slp-textarea"
            rows={field.type === 'html' || field.type === 'liquid' ? 4 : 3}
            value={String(val)}
            onChange={(e) => onChange(e.target.value)}
            placeholder={
              field.type === 'richtext'
                ? '<p>Enter rich text...</p>'
                : field.placeholder || ''
            }
          />
        );

      case 'color':
      case 'color_background':
        return (
          <div className="slp-color-row">
            <input
              type="color"
              className="slp-color-swatch"
              value={/^#[0-9a-f]{6}$/i.test(String(val)) ? String(val) : '#33333b'}
              onChange={(e) => onChange(e.target.value)}
              aria-label={label}
            />
            <input
              type="text"
              className="slp-input"
              value={String(val)}
              onChange={(e) => onChange(e.target.value)}
              placeholder="#ffffff"
            />
          </div>
        );

      case 'range': {
        const min = Number(field.min ?? 0);
        const max = Number(field.max ?? 100);
        const step = Number(field.step ?? 1);
        const numVal = Number.isFinite(Number(val)) ? Number(val) : min;
        return (
          <div className="slp-range-row">
            <input
              type="range"
              className="slp-range"
              min={min}
              max={max}
              step={step}
              value={numVal}
              onChange={(e) => onChange(Number(e.target.value))}
            />
            <span className="slp-range-val">
              {numVal}
              {field.unit || ''}
            </span>
          </div>
        );
      }

      case 'number':
        return (
          <input
            type="number"
            className="slp-input"
            min={field.min}
            max={field.max}
            step={field.step ?? 'any'}
            value={val === '' ? '' : Number(val)}
            onChange={(e) =>
              onChange(e.target.value === '' ? '' : Number(e.target.value))
            }
          />
        );

      case 'select': {
        const options = Array.isArray(field.options) ? field.options : [];
        return (
          <select
            className="slp-input slp-select"
            value={String(val)}
            onChange={(e) => onChange(e.target.value)}
          >
            {options.map((opt) => (
              <option key={String(opt.value)} value={String(opt.value)}>
                {opt.label || opt.value}
              </option>
            ))}
          </select>
        );
      }

      case 'radio': {
        const options = Array.isArray(field.options) ? field.options : [];
        return (
          <div className="slp-radio-group">
            {options.map((opt) => (
              <label key={String(opt.value)} className="slp-radio-item">
                <input
                  type="radio"
                  name={`${field.id}-${Math.random()}`}
                  checked={String(val) === String(opt.value)}
                  onChange={() => onChange(opt.value)}
                />
                <span>{opt.label || opt.value}</span>
              </label>
            ))}
          </div>
        );
      }

      case 'collection': {
        const cols = Object.values(mockData?.collections || {});
        return (
          <select
            className="slp-input slp-select"
            value={String(val)}
            onChange={(e) => onChange(e.target.value)}
          >
            <option value="">-- Select Collection --</option>
            {cols.map((c) => (
              <option key={c.handle} value={c.handle}>
                {c.title} ({c.products_count ?? c.products?.length ?? 0})
              </option>
            ))}
          </select>
        );
      }

      case 'product': {
        const prods = Object.values(mockData?.all_products || {});
        return (
          <select
            className="slp-input slp-select"
            value={String(val)}
            onChange={(e) => onChange(e.target.value)}
          >
            <option value="">-- Select Product --</option>
            {prods.map((p) => (
              <option key={p.handle} value={p.handle}>
                {p.title}
              </option>
            ))}
          </select>
        );
      }

      case 'image_picker':
        return (
          <div className="slp-img-picker">
            {val ? (
              <div className="slp-img-preview-row">
                <img src={String(val)} alt={label} className="slp-img-thumb" />
                <button
                  type="button"
                  className="slp-icon-btn"
                  onClick={() => onChange('')}
                  title="Remove image"
                >
                  <X size={14} />
                </button>
              </div>
            ) : null}

            <div className="slp-img-actions">
              <button
                type="button"
                className="slp-mini-btn"
                onClick={() => fileRef.current?.click()}
              >
                <ImagePlus size={13} />
                <span>Upload Image</span>
              </button>
              <select
                className="slp-input slp-select"
                value={
                  SAMPLE_UPLOAD_IMAGES.some((s) => s.url === val) ? String(val) : ''
                }
                onChange={(e) => {
                  if (e.target.value) onChange(e.target.value);
                }}
                aria-label={`${label} sample preset`}
              >
                <option value="">Sample asset...</option>
                {SAMPLE_UPLOAD_IMAGES.map((sample) => (
                  <option key={sample.id} value={sample.url}>
                    {sample.label}
                  </option>
                ))}
              </select>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const blobUrl = URL.createObjectURL(file);
                  onRegisterBlobUrl?.(blobUrl);
                  onChange(blobUrl);
                  e.target.value = '';
                }}
              />
            </div>
          </div>
        );

      case 'url':
      case 'text':
      default:
        return (
          <input
            type={field.type === 'url' ? 'url' : 'text'}
            className="slp-input"
            value={String(val)}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.type === 'url' ? '/collections/featured' : field.placeholder || ''}
          />
        );
    }
  };

  return (
    <div className="slp-field">
      {field.type !== 'checkbox' && (
        <div className="slp-field-head">
          <label className="slp-field-label">{label}</label>
          <span className="slp-field-type">{field.type}</span>
        </div>
      )}
      {renderControl()}
      {field.info && <p className="slp-field-info">{field.info}</p>}
    </div>
  );
}

export function DynamicSettingsPanel({
  schema,
  settings,
  onChangeSetting,
  mockData,
  onRegisterBlobUrl,
}) {
  const fields = Array.isArray(schema?.settings) ? schema.settings : [];

  if (!schema) {
    return (
      <div className="slp-empty-pane">
        <p>No valid <code>{'{% schema %}'}</code> JSON detected in the editor.</p>
        <span>Add a schema tag with <code>"settings"</code> to unlock live customizer controls.</span>
      </div>
    );
  }

  if (fields.length === 0) {
    return (
      <div className="slp-empty-pane">
        <p><strong>{schema.name || 'Section'}</strong> defines 0 settings.</p>
      </div>
    );
  }

  return (
    <div className="slp-customizer-list">
      <div className="slp-section-meta">
        <span>{schema.name || 'Untitled Section'}</span>
        <span>{fields.filter((f) => f.id).length} settings</span>
      </div>
      {fields.map((field, idx) => (
        <SettingField
          key={field.id || `meta-${idx}`}
          field={field}
          value={field.id ? settings?.[field.id] : undefined}
          onChange={(nextVal) => field.id && onChangeSetting(field.id, nextVal)}
          mockData={mockData}
          onRegisterBlobUrl={onRegisterBlobUrl}
        />
      ))}
    </div>
  );
}

export function DynamicBlocksPanel({
  schema,
  blocks,
  onAddBlock,
  onRemoveBlock,
  onDuplicateBlock,
  onReorderBlocks,
  onUpdateBlockSetting,
  onResetBlocksToPreset,
  mockData,
  onRegisterBlobUrl,
}) {
  const [expandedIds, setExpandedIds] = useState({});
  const [dragIdx, setDragIdx] = useState(null);

  const schemaBlocks = Array.isArray(schema?.blocks) ? schema.blocks : [];
  const blockDefs = new Map(schemaBlocks.map((b) => [b.type, b]));
  const maxBlocks = typeof schema?.max_blocks === 'number' ? schema.max_blocks : null;
  const atLimit = maxBlocks !== null && blocks.length >= maxBlocks;

  if (!schema || schemaBlocks.length === 0) {
    return (
      <div className="slp-empty-pane">
        <p>This section schema does not declare any <code>"blocks"</code>.</p>
        <span>Add a <code>"blocks"</code> array inside <code>{'{% schema %}'}</code> to manage dynamic blocks.</span>
      </div>
    );
  }

  const toggleExpand = (id) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="slp-customizer-list">
      <div className="slp-section-meta">
        <span>
          Blocks ({blocks.length}
          {maxBlocks !== null ? ` / ${maxBlocks}` : ''})
        </span>
        {schema?.presets?.[0]?.blocks?.length > 0 && (
          <button
            type="button"
            className="slp-text-link"
            onClick={onResetBlocksToPreset}
          >
            Reset Preset Blocks
          </button>
        )}
      </div>

      <div className="slp-add-block-bar">
        {schemaBlocks.map((def) => (
          <button
            key={def.type}
            type="button"
            className="slp-mini-btn slp-mini-primary"
            disabled={atLimit}
            onClick={() => onAddBlock(def.type)}
            title={atLimit ? `Reached max_blocks limit (${maxBlocks})` : `Add ${def.name}`}
          >
            <Plus size={13} />
            <span>Add {def.name}</span>
          </button>
        ))}
      </div>

      {blocks.length === 0 ? (
        <div className="slp-empty-pane">
          <p>No active blocks yet. Click an Add button above.</p>
        </div>
      ) : (
        <div className="slp-block-stack">
          {blocks.map((block, idx) => {
            const def = blockDefs.get(block.type);
            const isOpen = expandedIds[block.id] ?? idx === 0;
            const summaryValue =
              block.settings?.heading ||
              block.settings?.title ||
              block.settings?.text ||
              block.settings?.question ||
              block.settings?.author ||
              block.settings?.item ||
              def?.name ||
              block.type;

            return (
              <div
                key={block.id}
                draggable
                onDragStart={() => setDragIdx(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIdx !== null && dragIdx !== idx) {
                    onReorderBlocks(dragIdx, idx);
                  }
                  setDragIdx(null);
                }}
                onDragEnd={() => setDragIdx(null)}
                className={`slp-block-item ${dragIdx === idx ? 'is-dragging' : ''}`}
              >
                <div className="slp-block-head" onClick={() => toggleExpand(block.id)}>
                  <span
                    className="slp-drag-grip"
                    title="Drag to reorder"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <GripVertical size={14} />
                  </span>
                  {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  <div className="slp-block-titles">
                    <span className="slp-block-name">{def?.name || block.type}</span>
                    <span className="slp-block-sub">
                      {String(summaryValue).replace(/<[^>]+>/g, '').slice(0, 42)}
                    </span>
                  </div>

                  <div className="slp-block-actions" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className="slp-icon-btn"
                      disabled={atLimit}
                      onClick={() => onDuplicateBlock(block)}
                      title={atLimit ? `Max ${maxBlocks} blocks` : 'Duplicate block'}
                    >
                      <Copy size={13} />
                    </button>
                    <button
                      type="button"
                      className="slp-icon-btn is-danger"
                      onClick={() => onRemoveBlock(block.id)}
                      title="Remove block"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="slp-block-body">
                    {(def?.settings || []).map((field, fIdx) => (
                      <SettingField
                        key={field.id || `bf-${fIdx}`}
                        field={field}
                        value={field.id ? block.settings?.[field.id] : undefined}
                        onChange={(nextVal) =>
                          field.id && onUpdateBlockSetting(block.id, field.id, nextVal)
                        }
                        mockData={mockData}
                        onRegisterBlobUrl={onRegisterBlobUrl}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
