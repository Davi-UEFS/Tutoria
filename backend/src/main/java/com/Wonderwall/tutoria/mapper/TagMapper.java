package com.Wonderwall.tutoria.mapper;

import com.Wonderwall.tutoria.dto.response.tag.TagResponseDTO;
import com.Wonderwall.tutoria.entity.Tag;
import org.mapstruct.Mapper;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring")
public interface TagMapper {

    TagResponseDTO toResponse(Tag tag);
}
